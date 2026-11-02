/**
 * Ficha operativa de una orden: servicios, evidencias, transiciones e historial.
 *
 * Las evidencias se asocian a la orden (`entityType=SERVICE_ORDER`). No hay
 * tareas persistentes ni estado por ítem. El historial sale de `listActivity`.
 * Completar pide el km de cierre (`PATCH mileage` y luego `POST complete`).
 *
 * Relacionados: ORDERS_SPEC.md, docs/api-contracts/06-service-orders.md.
 */
import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, computed, ElementRef, inject, OnInit, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { EMPTY, forkJoin, Observable, of } from 'rxjs';
import { catchError, finalize, switchMap } from 'rxjs/operators';
import { AuthService } from '../../core/auth/auth.service';
import { BreadcrumbService } from '../../core/navigation/breadcrumb.service';
import { APP_ROUTES, vehicleLifePath } from '../../core/navigation/routes';
import { PermissionService } from '../../core/permissions/permission.service';
import { FleetPermission } from '../../core/permissions/permissions';
import {
  ATTACHMENT_REPOSITORY,
  INVENTORY_REPOSITORY,
  SERVICE_CATALOG_REPOSITORY,
  SERVICE_ORDER_REPOSITORY,
  SERVICE_SUGGESTION_REPOSITORY,
  VEHICLE_REPOSITORY,
} from '../../data-access/tokens/repositories.tokens';
import {
  Attachment,
  AuditLog,
  Product,
  ServiceAuthorization,
  ServiceItemExecutionStatus,
  ServiceOrder,
  ServiceOrderItem,
  ServiceOrderProductUsage,
  ServiceOrderStatus,
  ServiceType,
  Vehicle,
} from '../../data-access/models';
import { formatCatalogPrice } from '../../shared/format/catalog-price';
import { OrderProductLinesComponent } from './components/order-product-lines/order-product-lines';
import { FleetBadgeComponent } from '../../shared/badge/fleet-badge';
import { FleetDialogService } from '../../shared/dialogs/fleet-dialog.service';
import { FleetErrorStateComponent } from '../../shared/error-state/fleet-error-state';
import { FLEET_DATE_FORMAT, FLEET_DATE_TIME_FORMAT } from '../../shared/format/fleet-date-format';
import { FleetPageHeaderComponent } from '../../shared/page-header/fleet-page-header';
import { FleetSkeletonComponent } from '../../shared/skeleton/fleet-skeleton';
import { FleetToastService } from '../../shared/toast/fleet-toast.service';
import {
  MAINTENANCE_RULE_LABEL,
  SERVICE_ORDER_STATUS_LABEL,
  serviceOrderStatusTone,
} from '../../shared/status/fleet-status-labels';
import {
  OrderCompleteDialogComponent,
  OrderCompleteDialogData,
} from './components/order-complete-dialog/order-complete-dialog';
import {
  ORDER_CANCEL_CONFIRM,
  ORDER_EVIDENCE_FAILED,
  ORDER_EVIDENCE_SAVED,
  ORDER_INVALID_ID,
  ORDER_LOAD_ERROR,
  ORDER_OBSERVATIONS_SAVED,
  ORDER_STATUS_FAILED,
  orderStatusActions,
} from './constants/order-detail.constants';
import { orderActivityActor, orderActivityTitle } from './utils/order-activity';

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
export class OrderDetailPage implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly auth = inject(AuthService);
  private readonly orders = inject(SERVICE_ORDER_REPOSITORY);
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
  private loadedVehicle: Vehicle | null = null;
  private readonly galleryInput = viewChild<ElementRef<HTMLInputElement>>('galleryInput');
  private readonly cameraInput = viewChild<ElementRef<HTMLInputElement>>('cameraInput');

  readonly order = signal<ServiceOrder | null>(null);
  readonly vehicleMileage = signal<number | null>(null);
  readonly evidences = signal<Attachment[]>([]);
  readonly activity = signal<AuditLog[]>([]);
  readonly loading = signal(true);
  readonly loadError = signal<string | null>(null);
  readonly mutating = signal(false);
  readonly savingNotes = signal(false);
  readonly notes = signal('');
  readonly pending = signal<PendingUpload[]>([]);
  readonly evidenceLabel = signal('');
  readonly products = signal<Product[]>([]);
  readonly serviceTypes = signal<ServiceType[]>([]);
  readonly authorizations = signal<ServiceAuthorization[]>([]);
  readonly workError = signal<string | null>(null);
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

  readonly canWrite = computed(() => this.permissions.can(FleetPermission.OrdersWrite));
  readonly canComplete = computed(() => this.permissions.can(FleetPermission.OrdersComplete));
  readonly canAuthorize = computed(() => this.permissions.can(FleetPermission.OrdersAuthorize));
  readonly isOpenWork = computed(() => {
    const status = this.order()?.status;
    return status === 'OPEN' || status === 'IN_PROGRESS' || status === 'DRAFT';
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
  readonly primaryAction = computed(() => this.statusActions()[0] ?? null);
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

  reload(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (!id) {
      this.loadError.set(ORDER_INVALID_ID);
      this.loading.set(false);
      return;
    }
    this.loading.set(true);
    this.loadError.set(null);
    const businessId = this.auth.businessId();
    this.orders.getById(businessId, id).subscribe({
      next: (order) => {
        this.order.set(order);
        this.notes.set(order.observations ?? '');
        this.breadcrumbs.setCurrentLabel(`Orden #${order.orderNumber}`);
        forkJoin({
          evidences: this.attachments
            .list(businessId, 'SERVICE_ORDER', id)
            .pipe(catchError(() => of([] as Attachment[]))),
          activity: this.orders
            .listActivity(businessId, id)
            .pipe(catchError(() => of([] as AuditLog[]))),
          vehicle: order.vehicleId
            ? this.vehicles.getById(businessId, order.vehicleId).pipe(catchError(() => of(null)))
            : of(null as Vehicle | null),
          products: this.inventory
            .listProducts(businessId, { pageSize: 200 })
            .pipe(
              catchError(() => of({ items: [] as Product[], total: 0, page: 1, pageSize: 200 })),
            ),
          catalog: this.catalog.list(businessId).pipe(catchError(() => of([] as ServiceType[]))),
          authorizations: this.orders
            .listAuthorizations(businessId, id)
            .pipe(catchError(() => of([] as ServiceAuthorization[]))),
        }).subscribe({
          next: ({ evidences, activity, vehicle, products, catalog, authorizations }) => {
            this.evidences.set(evidences);
            this.activity.set(activity);
            this.vehicleMileage.set(vehicle?.currentMileage ?? null);
            this.loadedVehicle = vehicle;
            this.products.set(products.items);
            this.serviceTypes.set(catalog);
            this.authorizations.set(authorizations);
            this.loading.set(false);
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

  addExtraService(): void {
    const order = this.order();
    const type = this.serviceTypes().find((item) => item.id === this.extraServiceId);
    if (!order || !type || !this.canWrite()) {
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
          this.orders
            .addItem(this.auth.businessId(), order.id, {
              serviceTypeId: type.id,
              serviceTypeCode: type.code,
              serviceTypeName: type.name,
              productUsages,
              ...this.actor(),
            })
            .subscribe({
              next: (updated) => {
                this.order.set(updated);
                this.extraServiceId = '';
                this.refreshActivity(updated.id);
              },
              error: (err: Error) => this.workError.set(err.message),
            });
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
    this.workError.set(null);
    this.orders
      .addProductUsage(
        this.auth.businessId(),
        order.id,
        item.id,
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
        this.actor(),
      )
      .subscribe({
        next: (updated) => {
          this.order.set(updated);
          this.refreshActivity(updated.id);
        },
        error: (err: Error) => this.workError.set(err.message),
      });
  }

  onPlanned(item: ServiceOrderItem, productId: string, quantity: number): void {
    this.patchUsage(item, productId, { quantity, plannedQuantity: quantity });
  }

  onRemoveUsage(item: ServiceOrderItem, productId: string): void {
    const order = this.order();
    if (!order) {
      return;
    }
    this.orders
      .removeProductUsage(this.auth.businessId(), order.id, item.id, productId, this.actor())
      .subscribe({
        next: (updated) => {
          this.order.set(updated);
          this.refreshActivity(updated.id);
        },
        error: (err: Error) => this.workError.set(err.message),
      });
  }

  onReplaceUsage(item: ServiceOrderItem, productId: string, nextProductId: string): void {
    const product = this.products().find((entry) => entry.id === nextProductId);
    if (!product) {
      return;
    }
    this.patchUsage(item, productId, {
      productId: product.id,
      productName: product.name,
      sku: product.sku,
      unit: product.unit,
      unitPrice: product.price,
    });
  }

  onConsumption(
    item: ServiceOrderItem,
    productId: string,
    consumedQuantity: number,
    unusedQuantity: number,
  ): void {
    const order = this.order();
    if (!order) {
      return;
    }
    this.orders
      .recordConsumption(
        this.auth.businessId(),
        order.id,
        item.id,
        productId,
        consumedQuantity,
        unusedQuantity,
        this.actor(),
      )
      .subscribe({
        next: (updated) => {
          this.order.set(updated);
          this.workError.set(null);
          this.refreshActivity(updated.id);
        },
        error: (err: Error) => this.workError.set(err.message),
      });
  }

  requestAuth(item: ServiceOrderItem): void {
    const order = this.order();
    if (!order) {
      return;
    }
    this.orders
      .requestAuthorization(this.auth.businessId(), order.id, item.id, this.actor())
      .subscribe({
        next: (updated) => {
          this.order.set(updated);
          this.reloadAuthorizations(updated.id);
          this.refreshActivity(updated.id);
        },
        error: (err: Error) => this.workError.set(err.message),
      });
  }

  decideAuth(item: ServiceOrderItem, decision: 'APPROVED' | 'REJECTED'): void {
    const order = this.order();
    if (!order || !item.authorizationId) {
      return;
    }
    this.orders
      .decideAuthorization(
        this.auth.businessId(),
        order.id,
        item.authorizationId,
        decision,
        this.actor(),
      )
      .subscribe({
        next: (updated) => {
          this.order.set(updated);
          this.reloadAuthorizations(updated.id);
          this.refreshActivity(updated.id);
        },
        error: (err: Error) => this.workError.set(err.message),
      });
  }

  recordResult(
    item: ServiceOrderItem,
    status: Extract<ServiceItemExecutionStatus, 'DONE' | 'NOT_PERFORMED'>,
  ): void {
    const order = this.order();
    if (!order) {
      return;
    }
    this.orders
      .recordItemResult(this.auth.businessId(), order.id, item.id, status, this.actor())
      .subscribe({
        next: (updated) => {
          this.order.set(updated);
          this.workError.set(null);
          this.refreshActivity(updated.id);
        },
        error: (err: Error) => this.workError.set(err.message),
      });
  }

  private patchUsage(
    item: ServiceOrderItem,
    productId: string,
    patch: Partial<ServiceOrderProductUsage>,
  ): void {
    const order = this.order();
    if (!order) {
      return;
    }
    this.orders
      .updateProductUsage(this.auth.businessId(), order.id, item.id, productId, patch, this.actor())
      .subscribe({
        next: (updated) => {
          this.order.set(updated);
          this.refreshActivity(updated.id);
        },
        error: (err: Error) => this.workError.set(err.message),
      });
  }

  private actor(): { actorUserId: string; actorName: string } {
    const user = this.auth.requireUser();
    return { actorUserId: user.id, actorName: user.fullName };
  }

  private reloadAuthorizations(orderId: string): void {
    this.orders.listAuthorizations(this.auth.businessId(), orderId).subscribe({
      next: (items) => this.authorizations.set(items),
    });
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
    const ref = kind === 'camera' ? this.cameraInput() : this.galleryInput();
    ref?.nativeElement.click();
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
        },
        error: (err: Error) => this.toast.error(err.message || ORDER_STATUS_FAILED),
      });
  }

  private applyStatusChange(order: ServiceOrder, request$: Observable<ServiceOrder>): void {
    this.mutating.set(true);
    request$.pipe(finalize(() => this.mutating.set(false))).subscribe({
      next: (updated) => {
        this.order.set(updated);
        this.toast.success(`Orden #${updated.orderNumber}: ${this.statusLabel[updated.status]}`);
        this.refreshActivity(updated.id);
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
