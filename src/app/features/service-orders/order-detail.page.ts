/**
 * Ficha de orden: resumen al entrar; modo trabajo bajo demanda.
 *
 * Al abrir se muestra solo lectura. «Editar orden» abre un borrador local:
 * Guardar persiste; Cancelar / salir con cambios pide descarte (mismo patrón
 * que formularios + `unsavedChangesGuard`).
 * `?mode=work` fuerza el modo trabajo. Evidencias = `SERVICE_ORDER`.
 * El H1 es shared element con el número del listado (KMDS-006); mientras
 * carga se pinta el encabezado provisional que viaja en el `state`.
 *
 * Relacionados: ORDERS_SPEC.md, docs/api-contracts/06-service-orders.md.
 */
import { DatePipe, DecimalPipe } from '@angular/common';
import {
  afterNextRender,
  Component,
  computed,
  ElementRef,
  HostListener,
  inject,
  Injector,
  OnInit,
  signal,
  viewChild,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatTooltipModule } from '@angular/material/tooltip';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { concat, EMPTY, forkJoin, Observable, of } from 'rxjs';
import { catchError, finalize, map, shareReplay, switchMap, toArray } from 'rxjs/operators';
import { AuthService } from '../../core/auth/auth.service';
import { UnsavedChangesAware } from '../../core/guards/unsaved-changes.guard';
import { BreadcrumbService } from '../../core/navigation/breadcrumb.service';
import { APP_ROUTES, vehicleLifePath } from '../../core/navigation/routes';
import { PermissionService } from '../../core/permissions/permission.service';
import { FleetPermission } from '../../core/permissions/permissions';
import {
  ATTACHMENT_REPOSITORY,
  CUSTOMER_REPOSITORY,
  INVENTORY_REPOSITORY,
  SERVICE_CATALOG_REPOSITORY,
  SERVICE_ORDER_REPOSITORY,
  SERVICE_SUGGESTION_REPOSITORY,
  VEHICLE_REPOSITORY,
} from '../../data-access/tokens/repositories.tokens';
import {
  Attachment,
  AuditLog,
  Customer,
  customerDisplayName,
  Product,
  ServiceOrder,
  ServiceOrderItem,
  ServiceOrderProductUsage,
  ServiceOrderStatus,
  ServiceType,
  Vehicle,
} from '../../data-access/models';
import { formatCatalogPrice } from '../../shared/format/catalog-price';
import { OrderProductLinesComponent } from './components/order-product-lines/order-product-lines';
import { tablistKeyTarget } from '../../shared/a11y/tablist-keyboard';
import { FleetBadgeComponent } from '../../shared/badge/fleet-badge';
import { FleetDialogService } from '../../shared/dialogs/fleet-dialog.service';
import { FleetErrorStateComponent } from '../../shared/error-state/fleet-error-state';
import { FLEET_DATE_FORMAT, FLEET_DATE_TIME_FORMAT } from '../../shared/format/fleet-date-format';
import {
  entityTransitionName,
  injectEntityPreview,
} from '../../shared/motion/fleet-entity-preview';
import { FleetPageHeaderComponent } from '../../shared/page-header/fleet-page-header';
import { orderDetailTitle } from './constants/orders-list.constants';
import { FleetSkeletonComponent } from '../../shared/skeleton/fleet-skeleton';
import { FleetToastService } from '../../shared/toast/fleet-toast.service';
import {
  MAINTENANCE_RULE_LABEL,
  SERVICE_ORDER_STATUS_LABEL,
  serviceOrderStatusTone,
} from '../../shared/status/fleet-status-labels';
import { OrderCameraDialogComponent } from './components/order-camera-dialog/order-camera-dialog';
import {
  OrderCompleteDialogComponent,
  OrderCompleteDialogData,
} from './components/order-complete-dialog/order-complete-dialog';
import {
  ORDER_CANCEL_CONFIRM,
  ORDER_CANCEL_EDIT,
  ORDER_DISCARD_EDIT,
  ORDER_ENTER_WORK_OPEN,
  ORDER_ENTER_WORK_PROGRESS,
  ORDER_EVIDENCE_FAILED,
  ORDER_EVIDENCE_SAVED,
  ORDER_INVALID_ID,
  ORDER_LOAD_ERROR,
  ORDER_OBSERVATIONS_SAVED,
  ORDER_SAVE_WORK,
  ORDER_STATUS_FAILED,
  ORDER_WORK_SAVED_MESSAGE,
  ORDER_WORK_SAVED_TITLE,
  orderStatusActions,
} from './constants/order-detail.constants';
import { orderActivityActor, orderActivityTitle } from './utils/order-activity';
import {
  buildOrderWorkOps,
  cloneOrder,
  newDraftItemId,
  OrderWorkOp,
  ordersEqualForWork,
} from './utils/order-work-draft';

type OrderDetailViewMode = 'summary' | 'work';
type OrderDetailTab = 'services' | 'evidence' | 'notes' | 'history';

/** Orden visual de las pestañas del detalle (teclado del tablist). */
const ORDER_DETAIL_TABS: readonly OrderDetailTab[] = ['services', 'evidence', 'notes', 'history'];

interface PendingUpload {
  readonly id: string;
  readonly file: File;
  readonly previewUrl: string | null;
  readonly status: 'uploading' | 'error';
  readonly error?: string;
}

@Component({
  selector: 'app-order-detail-page',
  imports: [
    MatButtonModule,
    MatIconModule,
    MatMenuModule,
    MatTooltipModule,
    RouterLink,
    DatePipe,
    DecimalPipe,
    FormsModule,
    FleetPageHeaderComponent,
    FleetSkeletonComponent,
    FleetErrorStateComponent,
    FleetBadgeComponent,
    OrderProductLinesComponent,
  ],
  templateUrl: './order-detail.page.html',
  styleUrl: './order-detail.page.scss',
})
export class OrderDetailPage implements OnInit, UnsavedChangesAware {
  private readonly route = inject(ActivatedRoute);
  private readonly auth = inject(AuthService);
  private readonly orders = inject(SERVICE_ORDER_REPOSITORY);
  private readonly customers = inject(CUSTOMER_REPOSITORY);
  private readonly vehicles = inject(VEHICLE_REPOSITORY);
  private readonly attachments = inject(ATTACHMENT_REPOSITORY);
  private readonly inventory = inject(INVENTORY_REPOSITORY);
  private readonly catalog = inject(SERVICE_CATALOG_REPOSITORY);
  private readonly suggestions = inject(SERVICE_SUGGESTION_REPOSITORY);
  private readonly breadcrumbs = inject(BreadcrumbService);
  private readonly permissions = inject(PermissionService);
  private readonly dialogs = inject(FleetDialogService);
  private readonly dialog = inject(MatDialog);
  private readonly toast = inject(FleetToastService);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injector = inject(Injector);
  private loadedVehicle: Vehicle | null = null;
  /** Snapshot al entrar a editar; Cancelar restaura esto. */
  private editBaseline: ServiceOrder | null = null;
  private notesBaseline = '';
  private leavePrompt$: Observable<boolean> | null = null;
  /** Marca explícita de borrador tocado (más fiable que solo el fingerprint). */
  private readonly workDirty = signal(false);
  private readonly galleryInput = viewChild<ElementRef<HTMLInputElement>>('galleryInput');
  private readonly cameraInput = viewChild<ElementRef<HTMLInputElement>>('cameraInput');

  /** Encabezado provisional enviado por el listado; solo mientras carga (KMDS-006). */
  readonly preview = signal(injectEntityPreview('order', this.route.snapshot.paramMap.get('id')));
  readonly transitionName = (id: string) => entityTransitionName('order', id);
  readonly detailTitle = orderDetailTitle;

  readonly order = signal<ServiceOrder | null>(null);
  readonly vehicleMileage = signal<number | null>(null);
  readonly evidences = signal<Attachment[]>([]);
  readonly activity = signal<AuditLog[]>([]);
  readonly loading = signal(true);
  readonly loadError = signal<string | null>(null);
  readonly mutating = signal(false);
  readonly savingWork = signal(false);
  readonly savingNotes = signal(false);
  readonly notes = signal('');
  readonly pending = signal<PendingUpload[]>([]);
  readonly evidenceLabel = signal('');
  readonly products = signal<Product[]>([]);
  readonly serviceTypes = signal<ServiceType[]>([]);
  readonly workError = signal<string | null>(null);
  readonly viewMode = signal<OrderDetailViewMode>('summary');
  readonly detailTab = signal<OrderDetailTab>('services');
  readonly price = formatCatalogPrice;
  extraServiceId = '';
  extraProductId = '';
  extraQty = 1;

  readonly statusLabel = SERVICE_ORDER_STATUS_LABEL;
  readonly statusTone = serviceOrderStatusTone;
  readonly ruleLabel = MAINTENANCE_RULE_LABEL;
  readonly dateFormat = FLEET_DATE_FORMAT;
  readonly dateTimeFormat = FLEET_DATE_TIME_FORMAT;
  readonly ordersPath = APP_ROUTES.orders;
  readonly activityTitle = orderActivityTitle;
  readonly activityActor = orderActivityActor;
  readonly saveWorkLabel = ORDER_SAVE_WORK;
  readonly cancelEditLabel = ORDER_CANCEL_EDIT;

  readonly canWrite = computed(() => this.permissions.can(FleetPermission.OrdersWrite));
  readonly canComplete = computed(() => this.permissions.can(FleetPermission.OrdersComplete));
  readonly isOpenWork = computed(() => {
    const status = this.order()?.status;
    return status === 'OPEN' || status === 'IN_PROGRESS' || status === 'DRAFT';
  });
  /** Edición de productos / evidencias / notas: solo en modo trabajo. */
  readonly isEditingWork = computed(
    () => this.canWrite() && this.isOpenWork() && this.viewMode() === 'work',
  );
  readonly canEnterWork = computed(() => this.canWrite() && this.isOpenWork());
  readonly enterWorkLabel = computed(() => {
    const status = this.order()?.status;
    return status === 'IN_PROGRESS' ? ORDER_ENTER_WORK_PROGRESS : ORDER_ENTER_WORK_OPEN;
  });
  readonly statusActions = computed(() => {
    const order = this.order();
    if (!order || !this.canWrite()) {
      return [];
    }
    return orderStatusActions(order.status).filter(
      (action) => !action.complete || this.canComplete(),
    );
  });
  /**
   * CTA de ciclo de vida (Iniciar / Completar). Oculto en edición para dejar
   * espacio a Guardar; sigue disponible en el menú ⋮.
   */
  readonly primaryAction = computed(() => {
    if (this.isEditingWork()) {
      return null;
    }
    return this.statusActions().find((action) => !action.danger) ?? null;
  });
  /** Acciones secundarias + destructiva en menú «Más». */
  readonly menuActions = computed(() => {
    const primary = this.primaryAction();
    return this.statusActions().filter((action) => action !== primary);
  });
  readonly vehiclePath = computed(() => {
    const id = this.order()?.vehicleId;
    return id ? vehicleLifePath(id) : APP_ROUTES.vehicles;
  });
  readonly mileageBehindVehicle = computed(() => {
    const orderKm = this.order()?.mileage;
    const vehicleKm = this.vehicleMileage();
    return orderKm != null && vehicleKm != null && orderKm < vehicleKm;
  });

  ngOnInit(): void {
    this.reload();
  }

  @HostListener('window:beforeunload', ['$event'])
  onBeforeUnload(event: BeforeUnloadEvent): void {
    if (this.hasUnsavedWork()) {
      event.preventDefault();
      event.returnValue = true;
    }
  }

  canLeave(): boolean | Observable<boolean> {
    if (!this.hasUnsavedWork() || !this.auth.user()) {
      return true;
    }
    this.leavePrompt$ ??= this.promptDiscard().pipe(
      finalize(() => (this.leavePrompt$ = null)),
      shareReplay({ bufferSize: 1, refCount: false }),
    );
    return this.leavePrompt$;
  }

  private promptDiscard(): Observable<boolean> {
    return this.dialogs.confirm(ORDER_DISCARD_EDIT).pipe(map((discard) => discard === true));
  }

  enterWorkMode(): void {
    if (!this.canEnterWork()) {
      return;
    }
    this.captureEditBaseline();
    this.viewMode.set('work');
    this.workError.set(null);
  }

  cancelWorkEdit(): void {
    if (this.savingWork()) {
      return;
    }
    // Siempre pedir confirmación si el borrador se tocó (flag o diff).
    if (!this.hasUnsavedWork()) {
      this.discardWorkEdit();
      return;
    }
    this.promptDiscard().subscribe((ok) => {
      if (ok) {
        this.discardWorkEdit();
      }
    });
  }

  onNotesDraft(value: string): void {
    this.notes.set(value);
    if (this.editBaseline) {
      this.workDirty.set(true);
    }
  }

  saveWorkEdit(): void {
    const baseline = this.editBaseline;
    const draft = this.order();
    if (!baseline || !draft || this.savingWork()) {
      return;
    }
    if (!this.hasUnsavedWork()) {
      this.discardWorkEdit();
      return;
    }

    const ops = buildOrderWorkOps(baseline, draft);
    const notesChanged = (this.notes().trim() || '') !== (this.notesBaseline.trim() || '');
    this.workError.set(null);
    this.savingWork.set(true);

    const persist$ =
      ops.length === 0
        ? of(draft)
        : concat(...ops.map((op) => this.applyWorkOp(op))).pipe(
            toArray(),
            map((results) => results[results.length - 1] ?? draft),
          );

    persist$
      .pipe(
        switchMap((updated) => {
          if (!notesChanged) {
            return of(updated);
          }
          return this.orders.update(this.auth.businessId(), updated.id, {
            observations: this.notes().trim() || undefined,
          });
        }),
        finalize(() => this.savingWork.set(false)),
      )
      .subscribe({
        next: (updated) => {
          this.order.set(updated);
          this.notes.set(updated.observations ?? '');
          this.editBaseline = null;
          this.notesBaseline = '';
          this.workDirty.set(false);
          this.viewMode.set('summary');
          this.workError.set(null);
          this.refreshActivity(updated.id);
          void this.dialogs.result({
            title: ORDER_WORK_SAVED_TITLE,
            message: ORDER_WORK_SAVED_MESSAGE,
            confirmLabel: 'Entendido',
            tone: 'success',
          });
        },
        error: (err: Error) => this.workError.set(err.message || ORDER_STATUS_FAILED),
      });
  }

  setDetailTab(tab: OrderDetailTab): void {
    this.detailTab.set(tab);
  }

  /** Activación automática: los paneles ya están cargados con la orden. */
  onDetailTabKeydown(event: KeyboardEvent, index: number): void {
    const target = tablistKeyTarget(event.key, index, ORDER_DETAIL_TABS.length);
    if (target === null) {
      return;
    }
    event.preventDefault();
    const next = ORDER_DETAIL_TABS[target];
    this.setDetailTab(next);
    queueMicrotask(() => document.getElementById(`order-tab-${next}`)?.focus());
  }

  reload(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (!id) {
      this.loadError.set(ORDER_INVALID_ID);
      this.loading.set(false);
      return;
    }
    const forceWork = this.route.snapshot.queryParamMap.get('mode') === 'work';
    // No pisar una sesión de edición en curso (baseline + dirty).
    const keepEditSession = this.viewMode() === 'work' && this.editBaseline !== null;
    if (!keepEditSession) {
      this.viewMode.set(forceWork ? 'work' : 'summary');
    }
    this.loading.set(true);
    this.loadError.set(null);
    const businessId = this.auth.businessId();
    this.orders.getById(businessId, id).subscribe({
      next: (order) => {
        if (!keepEditSession) {
          this.order.set(order);
          this.notes.set(order.observations ?? '');
        }
        this.breadcrumbs.setCurrentLabel(`Orden #${(this.order() ?? order).orderNumber}`);
        forkJoin({
          evidences: this.attachments
            .list(businessId, 'SERVICE_ORDER', id)
            .pipe(catchError(() => of([] as Attachment[]))),
          activity: this.orders
            .listActivity(businessId, id)
            .pipe(catchError(() => of([] as AuditLog[]))),
          customer: order.customerId
            ? this.customers
                .getById(businessId, order.customerId)
                .pipe(catchError(() => of(null as Customer | null)))
            : of(null as Customer | null),
          vehicle: order.vehicleId
            ? this.vehicles.getById(businessId, order.vehicleId).pipe(catchError(() => of(null)))
            : of(null as Vehicle | null),
          products: this.inventory
            .listProducts(businessId, { pageSize: 200 })
            .pipe(
              catchError(() => of({ items: [] as Product[], total: 0, page: 1, pageSize: 200 })),
            ),
          catalog: this.catalog.list(businessId).pipe(catchError(() => of([] as ServiceType[]))),
        }).subscribe({
          next: ({ evidences, activity, customer, vehicle, products, catalog }) => {
            this.evidences.set(evidences);
            this.activity.set(activity);
            this.vehicleMileage.set(vehicle?.currentMileage ?? null);
            this.loadedVehicle = vehicle;
            this.products.set(products.items);
            this.serviceTypes.set(catalog);
            if (!keepEditSession) {
              // API Nest puede no traer proyecciones; completar desde entidades.
              this.order.update((current) =>
                current
                  ? {
                      ...current,
                      customerName:
                        current.customerName ||
                        (customer ? customerDisplayName(customer) : undefined),
                      vehiclePlate: current.vehiclePlate || vehicle?.plate,
                      vehicleLabel:
                        current.vehicleLabel ||
                        (vehicle
                          ? `${vehicle.plate} · ${vehicle.brand} ${vehicle.line}`
                          : undefined),
                    }
                  : current,
              );
            }
            this.loading.set(false);
            if (this.viewMode() === 'work' && !this.editBaseline) {
              this.captureEditBaseline();
            }
          },
        });
      },
      error: () => {
        this.loadError.set(ORDER_LOAD_ERROR);
        this.loading.set(false);
      },
    });
  }

  saveNotes(): void {
    const order = this.order();
    if (!order || this.savingNotes() || !this.canWrite() || !this.isOpenWork()) {
      return;
    }
    // En modo edición las notas van con Guardar del header.
    if (this.isEditingWork()) {
      return;
    }
    this.savingNotes.set(true);
    this.orders
      .update(this.auth.businessId(), order.id, { observations: this.notes().trim() || undefined })
      .pipe(finalize(() => this.savingNotes.set(false)))
      .subscribe({
        next: (updated) => {
          this.order.set(updated);
          this.toast.success(ORDER_OBSERVATIONS_SAVED);
        },
        error: (err: Error) => this.toast.error(err.message || ORDER_STATUS_FAILED),
      });
  }

  executionLabel(item: ServiceOrderItem): string {
    switch (item.executionStatus) {
      case 'PENDING_AUTHORIZATION':
        return 'Pendiente de autorización';
      case 'AUTHORIZED':
        return 'Autorizado';
      case 'DONE':
        return 'Realizado';
      case 'NOT_PERFORMED':
        return 'No realizado';
      default:
        return item.origin === 'ADDITIONAL' ? 'Servicio adicional' : 'Previsto';
    }
  }

  availableServiceTypes(): ServiceType[] {
    const taken = new Set(this.order()?.items.map((item) => item.serviceTypeId) ?? []);
    return this.serviceTypes().filter((type) => type.status === 'ACTIVE' && !taken.has(type.id));
  }

  /** Servicios más recientes primero (posición / alta). */
  itemsDesc(order: ServiceOrder): ServiceOrderItem[] {
    return [...order.items].reverse();
  }

  /** Productos del servicio: último agregado primero. */
  usagesDesc(item: ServiceOrderItem): ServiceOrderProductUsage[] {
    return [...item.productUsages].reverse();
  }

  addExtraService(): void {
    const order = this.order();
    const type = this.serviceTypes().find((item) => item.id === this.extraServiceId);
    if (!order || !type || !this.isEditingWork()) {
      return;
    }
    const vehicle = this.loadedVehicle;
    this.workError.set(null);
    this.suggestions
      .resolve(
        this.auth.businessId(),
        type.id,
        vehicle
          ? {
              brand: vehicle.brand,
              line: vehicle.line,
              year: vehicle.year,
              engineCapacity: vehicle.engineCapacity,
              version: vehicle.version,
            }
          : null,
      )
      .subscribe({
        next: (lines) => {
          const productUsages: ServiceOrderProductUsage[] = lines.map((line) => ({
            productId: line.productId,
            productName: line.productName,
            sku: line.sku,
            quantity: line.quantity,
            plannedQuantity: line.quantity,
            suggestedQuantity: line.quantity,
            reservedQuantity: 0,
            unit: line.unit,
            unitPrice: line.unitPrice,
            source: line.source === 'VEHICLE' ? 'SUGGESTED_VEHICLE' : 'SUGGESTED_GENERAL',
            suggestionId: line.suggestionId,
            ruleId: line.ruleId,
          }));
          this.patchOrderLocal({
            ...order,
            items: [
              ...order.items,
              {
                id: newDraftItemId(),
                serviceTypeId: type.id,
                serviceTypeCode: type.code,
                serviceTypeName: type.name,
                origin: 'ADDITIONAL',
                executionStatus: 'PENDING_AUTHORIZATION',
                productUsages,
              },
            ],
          });
          this.extraServiceId = '';
        },
        error: (err: Error) => this.workError.set(err.message),
      });
  }

  addExtraProduct(item: ServiceOrderItem): void {
    const order = this.order();
    const product = this.products().find((entry) => entry.id === this.extraProductId);
    if (!order || !product || product.status !== 'ACTIVE' || this.extraQty <= 0) {
      this.workError.set('Elige un producto activo y una cantidad.');
      return;
    }
    if (item.productUsages.some((u) => u.productId === product.id)) {
      this.workError.set('Ese producto ya está en el servicio.');
      return;
    }
    this.workError.set(null);
    this.patchOrderLocal({
      ...order,
      items: order.items.map((row) =>
        row.id === item.id
          ? {
              ...row,
              productUsages: [
                ...row.productUsages,
                {
                  productId: product.id,
                  productName: product.name,
                  sku: product.sku,
                  quantity: this.extraQty,
                  plannedQuantity: this.extraQty,
                  reservedQuantity: 0,
                  unit: product.unit,
                  unitPrice: product.price,
                  source: 'MANUAL',
                },
              ],
            }
          : row,
      ),
    });
    this.extraProductId = '';
  }

  onPlanned(item: ServiceOrderItem, productId: string, quantity: number): void {
    this.patchUsageLocal(item.id, productId, { quantity, plannedQuantity: quantity });
  }

  onRemoveUsage(item: ServiceOrderItem, productId: string): void {
    const order = this.order();
    if (!order) {
      return;
    }
    this.patchOrderLocal({
      ...order,
      items: order.items.map((row) =>
        row.id === item.id
          ? {
              ...row,
              productUsages: row.productUsages.filter((u) => u.productId !== productId),
            }
          : row,
      ),
    });
  }

  onReplaceUsage(item: ServiceOrderItem, productId: string, nextProductId: string): void {
    const product = this.products().find((entry) => entry.id === nextProductId);
    if (!product) {
      return;
    }
    this.patchUsageLocal(item.id, productId, {
      productId: product.id,
      productName: product.name,
      sku: product.sku,
      unit: product.unit,
      unitPrice: product.price,
    });
  }

  private patchUsageLocal(
    itemId: string,
    productId: string,
    patch: Partial<ServiceOrderProductUsage>,
  ): void {
    const order = this.order();
    if (!order) {
      return;
    }
    this.patchOrderLocal({
      ...order,
      items: order.items.map((row) =>
        row.id === itemId
          ? {
              ...row,
              productUsages: row.productUsages.map((u) =>
                u.productId === productId ? { ...u, ...patch } : u,
              ),
            }
          : row,
      ),
    });
  }

  private patchOrderLocal(next: ServiceOrder): void {
    this.order.set(next);
    this.workDirty.set(true);
  }

  private captureEditBaseline(): void {
    const order = this.order();
    if (!order) {
      return;
    }
    this.editBaseline = cloneOrder(order);
    this.notesBaseline = this.notes();
    this.workDirty.set(false);
  }

  private discardWorkEdit(): void {
    if (this.editBaseline) {
      this.order.set(cloneOrder(this.editBaseline));
    }
    this.notes.set(this.notesBaseline);
    this.editBaseline = null;
    this.notesBaseline = '';
    this.workDirty.set(false);
    this.extraServiceId = '';
    this.extraProductId = '';
    this.viewMode.set('summary');
    this.workError.set(null);
  }

  private hasUnsavedWork(): boolean {
    if (this.workDirty()) {
      return true;
    }
    const baseline = this.editBaseline;
    const current = this.order();
    if (!baseline || !current) {
      return false;
    }
    if (buildOrderWorkOps(baseline, current).length > 0) {
      return true;
    }
    if (!ordersEqualForWork(baseline, current)) {
      return true;
    }
    return (this.notes().trim() || '') !== (this.notesBaseline.trim() || '');
  }

  private applyWorkOp(op: OrderWorkOp): Observable<ServiceOrder> {
    const order = this.order();
    if (!order) {
      return EMPTY;
    }
    const businessId = this.auth.businessId();
    const actor = this.actor();
    let request$: Observable<ServiceOrder>;
    switch (op.kind) {
      case 'addItem':
        request$ = this.orders.addItem(businessId, order.id, {
          serviceTypeId: op.serviceTypeId,
          serviceTypeCode: op.serviceTypeCode,
          serviceTypeName: op.serviceTypeName,
          productUsages: op.productUsages,
          ...actor,
        });
        break;
      case 'addUsage':
        request$ = this.orders.addProductUsage(businessId, order.id, op.itemId, op.usage, actor);
        break;
      case 'updateUsage':
        request$ = this.orders.updateProductUsage(
          businessId,
          order.id,
          op.itemId,
          op.productId,
          op.patch,
          actor,
        );
        break;
      case 'removeUsage':
        request$ = this.orders.removeProductUsage(
          businessId,
          order.id,
          op.itemId,
          op.productId,
          actor,
        );
        break;
    }
    return request$.pipe(
      map((updated) => {
        this.order.set(updated);
        return updated;
      }),
    );
  }

  private actor(): { actorUserId: string; actorName: string } {
    const user = this.auth.requireUser();
    return { actorUserId: user.id, actorName: user.fullName };
  }

  runStatus(to: ServiceOrderStatus, complete = false, danger = false): void {
    const order = this.order();
    if (!order || this.mutating()) {
      return;
    }
    if (complete) {
      this.promptAndComplete(order);
      return;
    }
    const confirm$ = danger ? this.dialogs.confirm(ORDER_CANCEL_CONFIRM) : of(true);
    confirm$.subscribe((ok) => {
      if (!ok) {
        return;
      }
      this.applyStatusChange(order, this.orders.changeStatus(this.auth.businessId(), order.id, to));
    });
  }

  pickFiles(kind: 'gallery' | 'camera'): void {
    if (kind === 'gallery') {
      this.galleryInput()?.nativeElement.click();
      return;
    }
    this.openCamera();
  }

  /** Abre la cámara del celular (`getUserMedia`); fallback al input nativo. */
  private openCamera(): void {
    this.dialog
      .open(OrderCameraDialogComponent, {
        // Ancho base centrado en PC; CSS lo pasa a fullscreen solo en <640px.
        width: '28rem',
        maxWidth: 'calc(100vw - 2rem)',
        maxHeight: '92dvh',
        autoFocus: 'dialog',
        restoreFocus: true,
        panelClass: 'fleet-camera-dialog-panel',
      })
      .afterClosed()
      .subscribe((result) => {
        if (result instanceof File) {
          this.uploadFile(result);
          return;
        }
        if (result === 'file-picker') {
          this.cameraInput()?.nativeElement.click();
        }
      });
  }

  onFilesSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const files = input.files ? Array.from(input.files) : [];
    input.value = '';
    for (const file of files) {
      this.uploadFile(file);
    }
  }

  retryUpload(item: PendingUpload): void {
    this.pending.update((list) => list.filter((p) => p.id !== item.id));
    this.uploadFile(item.file);
  }

  isImage(attachment: Attachment): boolean {
    return attachment.mimeType.startsWith('image/');
  }

  private uploadFile(file: File): void {
    const order = this.order();
    if (!order || !this.canWrite() || !this.isOpenWork()) {
      return;
    }
    const duplicate = this.pending().some(
      (p) => p.file.name === file.name && p.file.size === file.size && p.status === 'uploading',
    );
    if (duplicate) {
      return;
    }
    const id = `up-${file.name}-${file.size}-${file.lastModified}`;
    const previewUrl = file.type.startsWith('image/') ? URL.createObjectURL(file) : null;
    this.pending.update((list) => [...list, { id, file, previewUrl, status: 'uploading' }]);
    const reader = new FileReader();
    reader.onerror = () => this.markUploadError(id, ORDER_EVIDENCE_FAILED);
    reader.onload = () => {
      const user = this.auth.requireUser();
      this.attachments
        .upload(this.auth.businessId(), {
          entityType: 'SERVICE_ORDER',
          entityId: order.id,
          fileName: file.name,
          mimeType: file.type || 'application/octet-stream',
          sizeBytes: file.size,
          uploadedBy: user.id,
          uploadedByName: user.fullName,
          label: this.evidenceLabel().trim() || file.name,
          dataUrl: String(reader.result),
        })
        .subscribe({
          next: (saved) => {
            this.pending.update((list) => list.filter((p) => p.id !== id));
            this.evidences.update((items) => [saved, ...items]);
            this.toast.success(ORDER_EVIDENCE_SAVED);
            this.refreshActivity(order.id);
          },
          error: () => this.markUploadError(id, ORDER_EVIDENCE_FAILED),
        });
    };
    reader.readAsDataURL(file);
  }

  private promptAndComplete(order: ServiceOrder): void {
    const businessId = this.auth.businessId();
    const vehicle$ = order.vehicleId
      ? this.vehicles.getById(businessId, order.vehicleId).pipe(catchError(() => of(null)))
      : of(null);
    vehicle$
      .pipe(
        switchMap((vehicle) => {
          const vehicleMileage = vehicle?.currentMileage ?? order.mileage;
          const data: OrderCompleteDialogData = {
            orderNumber: order.orderNumber,
            orderMileage: order.mileage,
            vehicleMileage,
            vehicleLabel: order.vehicleLabel || order.vehiclePlate || '',
          };
          return this.dialog
            .open<OrderCompleteDialogComponent, OrderCompleteDialogData, number>(
              OrderCompleteDialogComponent,
              {
                data,
                width: '32rem',
                autoFocus: 'first-tabbable',
                restoreFocus: true,
                disableClose: true,
                panelClass: 'fleet-complete-dialog-panel',
              },
            )
            .afterClosed();
        }),
        switchMap((mileage) => {
          if (typeof mileage !== 'number') {
            return EMPTY;
          }
          this.mutating.set(true);
          return this.orders.update(businessId, order.id, { mileage }).pipe(
            switchMap(() => this.orders.complete(businessId, order.id)),
            finalize(() => this.mutating.set(false)),
          );
        }),
      )
      .subscribe({
        next: (updated) => {
          this.order.set(updated);
          if (typeof updated.mileage === 'number') {
            this.vehicleMileage.set(updated.mileage);
          }
          this.toast.success(`Orden #${updated.orderNumber}: ${this.statusLabel[updated.status]}`);
          this.refreshActivity(updated.id);
          this.recoverLostFocus();
        },
        error: (err: Error) => {
          this.toast.error(err.message || ORDER_STATUS_FAILED);
          this.recoverLostFocus();
        },
      });
  }

  /**
   * El diálogo devuelve el foco al CTA que lo abrió; si al terminar ese CTA ya
   * no existe (orden completada) o el foco cayó en `body`, va al CTA visible o,
   * sin él, al H1 (foco programático). Se resuelve en el momento: sin refs.
   */
  private recoverLostFocus(): void {
    afterNextRender(
      () => {
        const root = this.host.nativeElement;
        const doc = root.ownerDocument;
        const active = doc.activeElement;
        if (active && active !== doc.body && active.isConnected) {
          return;
        }
        const visible = (el: HTMLElement) =>
          typeof el.checkVisibility === 'function' ? el.checkVisibility() : true;
        const action = [...root.querySelectorAll<HTMLElement>('.order-primary-action')].find(
          visible,
        );
        const target = action ?? root.querySelector<HTMLElement>('fleet-page-header h1');
        if (!target) {
          return;
        }
        if (!action) {
          target.tabIndex = -1;
        }
        target.focus();
      },
      { injector: this.injector },
    );
  }

  private applyStatusChange(
    order: ServiceOrder,
    request$: Observable<ServiceOrder>,
    options?: { enterWork?: boolean },
  ): void {
    this.mutating.set(true);
    request$.pipe(finalize(() => this.mutating.set(false))).subscribe({
      next: (updated) => {
        this.order.set(updated);
        this.toast.success(`Orden #${updated.orderNumber}: ${this.statusLabel[updated.status]}`);
        this.refreshActivity(updated.id);
        if (options?.enterWork || updated.status === 'IN_PROGRESS') {
          this.enterWorkMode();
        }
        if (updated.status === 'COMPLETED' || updated.status === 'CANCELLED') {
          this.viewMode.set('summary');
        }
      },
      error: (err: Error) => this.toast.error(err.message || ORDER_STATUS_FAILED),
    });
  }

  private markUploadError(id: string, error: string): void {
    this.pending.update((list) =>
      list.map((item) => (item.id === id ? { ...item, status: 'error', error } : item)),
    );
  }

  private refreshActivity(orderId: string): void {
    this.orders.listActivity(this.auth.businessId(), orderId).subscribe({
      next: (logs) => this.activity.set(logs),
    });
  }
}
