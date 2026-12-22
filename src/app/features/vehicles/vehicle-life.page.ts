/**
 * Hoja de vida del vehículo (`/app/vehicles/:id`).
 *
 * Consulta historial agregado (`getLifeHistory`) y relaciona evidencias
 * polimórficas a cada evento con `relatedEntityType`/`relatedEntityId`. Muestra
 * actores solo si el ítem trae nombres (`actorName`, `operatorName`,
 * `uploadedByName`). Con `VehiclesWrite` ofrece Inactivar/Activar y edición.
 * El aside compacta identificación / mantenimientos / documentos en un
 * acordeón multi-expand. Documentos vigentes no se listan: no hay repositorio
 * (MVP2). El título es shared element con la placa del listado y el contenido
 * entra con fundido al reemplazar el skeleton (KMDS). Si el listado envió la
 * vista previa (`vehicle-life-preview.ts`), el encabezado se pinta mientras
 * carga para que el morph tenga destino al capturar la vista nueva.
 *
 * Relacionados: utils/vehicle-life.ts, VEHICLES_SPEC.md,
 * docs/api-contracts/07-audit.md, 08-attachments.md.
 */
import { DecimalPipe, DatePipe, formatDate } from '@angular/common';
import { Component, computed, DestroyRef, inject, LOCALE_ID, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Title } from '@angular/platform-browser';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatExpansionModule } from '@angular/material/expansion';
import { MatIconModule } from '@angular/material/icon';
import { forkJoin, of } from 'rxjs';
import { catchError, finalize, map, switchMap } from 'rxjs/operators';
import { AuthService } from '../../core/auth/auth.service';
import { BreadcrumbService } from '../../core/navigation/breadcrumb.service';
import { vehicleEditPath } from '../../core/navigation/routes';
import { PermissionService } from '../../core/permissions/permission.service';
import { FleetPermission } from '../../core/permissions/permissions';
import {
  ATTACHMENT_REPOSITORY,
  CUSTOMER_REPOSITORY,
  MAINTENANCE_REPOSITORY,
  SERVICE_CATALOG_REPOSITORY,
  SERVICE_ORDER_REPOSITORY,
  VEHICLE_REPOSITORY,
} from '../../data-access/tokens/repositories.tokens';
import {
  Attachment,
  Customer,
  MaintenanceSchedule,
  ServiceType,
  Vehicle,
  VehicleLifeHistory,
  VehicleMileageLog,
} from '../../data-access/models';
import { FleetBadgeComponent } from '../../shared/badge/fleet-badge';
import { FleetPageHeaderComponent } from '../../shared/page-header/fleet-page-header';
import { vehicleTransitionName } from '../../shared/motion/fleet-view-transition-name.directive';
import { FleetSkeletonComponent } from '../../shared/skeleton/fleet-skeleton';
import { FLEET_DATE_FORMAT, FLEET_DATE_TIME_FORMAT } from '../../shared/format/fleet-date-format';
import {
  MAINTENANCE_RULE_LABEL,
  MAINTENANCE_STATUS_LABEL,
  maintenanceStatusTone,
} from '../../shared/status/fleet-status-labels';
import { VehicleLoadErrorComponent } from './components/vehicle-load-error/vehicle-load-error';
import {
  VEHICLE_LOAD_ERROR,
  VEHICLE_NOT_FOUND_LABEL,
  VEHICLE_NOT_FOUND_TITLE,
} from './constants/vehicle-form.constants';
import {
  VEHICLE_LIFE_EMPTY,
  VEHICLE_LIFE_EVIDENCE_PREVIEW,
  VEHICLE_LIFE_TYPE_ICON,
  VEHICLE_LIFE_TYPE_LABEL,
  VehicleLifeEventType,
  serviceTypeDisplayName,
} from './constants/vehicle-life.constants';
import { VehicleActionsService } from './services/vehicle-actions.service';
import {
  buildVehicleIdentityFields,
  evidenceCount,
  isImageAttachment,
  nextOpenSchedule,
  toLifeEventViews,
  uniqueEventTypes,
  VehicleLifeEventView,
  VehicleLifeKpi,
} from './utils/vehicle-life';
import { injectEntityPreview } from '../../shared/motion/fleet-entity-preview';
import { vehicleLifeTitle } from './utils/vehicle-life-preview';

@Component({
  selector: 'app-vehicle-life-page',
  imports: [
    DecimalPipe,
    DatePipe,
    RouterLink,
    MatButtonModule,
    MatExpansionModule,
    MatIconModule,
    FleetPageHeaderComponent,
    FleetSkeletonComponent,
    FleetBadgeComponent,
    VehicleLoadErrorComponent,
  ],
  templateUrl: './vehicle-life.page.html',
  styleUrl: './vehicle-life.page.scss',
})
export class VehicleLifePage implements OnInit {
  /** Shared element con la placa del listado (KMDS-006). */
  readonly titleTransitionName = vehicleTransitionName;
  private readonly route = inject(ActivatedRoute);
  private readonly auth = inject(AuthService);
  private readonly vehicles = inject(VEHICLE_REPOSITORY);
  private readonly customersRepo = inject(CUSTOMER_REPOSITORY);
  private readonly maintenance = inject(MAINTENANCE_REPOSITORY);
  private readonly attachments = inject(ATTACHMENT_REPOSITORY);
  private readonly orders = inject(SERVICE_ORDER_REPOSITORY);
  private readonly catalog = inject(SERVICE_CATALOG_REPOSITORY);
  private readonly breadcrumbs = inject(BreadcrumbService);
  private readonly documentTitle = inject(Title);
  private readonly permissions = inject(PermissionService);
  private readonly vehicleActions = inject(VehicleActionsService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly locale = inject(LOCALE_ID);

  /** Encabezado provisional enviado por el listado; solo mientras carga. */
  readonly preview = signal(injectEntityPreview('vehicle', this.route.snapshot.paramMap.get('id')));
  readonly vehicleTitle = vehicleLifeTitle;
  readonly history = signal<VehicleLifeHistory | null>(null);
  readonly schedules = signal<MaintenanceSchedule[]>([]);
  readonly attachmentsList = signal<Attachment[]>([]);
  readonly mileageLogs = signal<VehicleMileageLog[]>([]);
  readonly customer = signal<Customer | null>(null);
  readonly loading = signal(true);
  readonly loadError = signal<string | null>(null);
  readonly serviceTypeNames = signal<ReadonlyMap<string, string>>(new Map());
  readonly statusPending = signal(false);
  readonly typeFilter = signal<VehicleLifeEventType | ''>('');
  readonly expandedEvidence = signal<ReadonlySet<string>>(new Set());
  /** Identificación abierta por defecto (ficha más consultada). */
  readonly identityPanelOpen = signal(true);
  /** Abierto solo si hay próximo mantenimiento programado. */
  readonly maintenancePanelOpen = signal(false);
  /** Cerrado por defecto: stub MVP2. */
  readonly documentsPanelOpen = signal(false);

  readonly canWrite = computed(() => this.permissions.can(FleetPermission.VehiclesWrite));
  readonly canNavCustomers = computed(() => this.permissions.can(FleetPermission.NavCustomers));
  readonly canNavOrders = computed(() => this.permissions.can(FleetPermission.NavOrders));

  readonly vehicle = computed(() => this.history()?.vehicle ?? null);
  readonly editPath = computed(() => {
    const current = this.vehicle();
    return current ? vehicleEditPath(current.id) : null;
  });
  readonly vehicleStatusLabel = computed(() =>
    this.vehicle()?.status === 'ACTIVE' ? 'Activo' : 'Inactivo',
  );
  readonly vehicleStatusTone = computed(() =>
    this.vehicle()?.status === 'ACTIVE' ? 'ok' : 'muted',
  );
  readonly statusActionLabel = computed(() =>
    this.vehicle()?.status === 'ACTIVE' ? 'Inactivar' : 'Activar',
  );
  readonly headerDescription = computed(() => {
    const current = this.vehicle();
    if (!current) {
      return null;
    }
    return `Kilometraje actual: ${current.currentMileage.toLocaleString('es-CO')} km`;
  });

  readonly events = computed(() =>
    toLifeEventViews(
      this.history()?.items ?? [],
      this.attachmentsList(),
      this.mileageLogs(),
      this.canNavOrders(),
    ),
  );
  readonly eventTypes = computed(() => uniqueEventTypes(this.history()?.items ?? []));
  readonly visibleEvents = computed(() => {
    const filter = this.typeFilter();
    const list = this.events();
    return filter ? list.filter((event) => event.item.type === filter) : list;
  });
  readonly nextSchedule = computed(() => nextOpenSchedule(this.schedules()));
  readonly identityFields = computed(() =>
    buildVehicleIdentityFields(this.vehicle(), this.customer(), {
      customerHref: this.canNavCustomers(),
    }),
  );
  readonly kpis = computed(() => this.buildKpis());

  readonly emptyCopy = VEHICLE_LIFE_EMPTY;
  readonly typeLabel = VEHICLE_LIFE_TYPE_LABEL;
  readonly typeIcon = VEHICLE_LIFE_TYPE_ICON;
  readonly evidencePreview = VEHICLE_LIFE_EVIDENCE_PREVIEW;
  readonly statusLabel = MAINTENANCE_STATUS_LABEL;
  readonly statusTone = maintenanceStatusTone;
  readonly ruleLabel = MAINTENANCE_RULE_LABEL;
  readonly dateFormat = FLEET_DATE_FORMAT;
  readonly dateTimeFormat = FLEET_DATE_TIME_FORMAT;
  readonly isImage = isImageAttachment;

  ngOnInit(): void {
    this.reload();
  }

  reload(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (!id) {
      this.loadError.set('Identificador de vehículo no válido.');
      this.breadcrumbs.setCurrentLabel(VEHICLE_NOT_FOUND_LABEL);
      this.documentTitle.setTitle(VEHICLE_NOT_FOUND_TITLE);
      this.loading.set(false);
      return;
    }
    this.loading.set(true);
    this.loadError.set(null);
    const businessId = this.auth.businessId();

    this.vehicles
      .getLifeHistory(businessId, id)
      .pipe(
        switchMap((history) =>
          forkJoin({
            schedules: this.maintenance.list(businessId, id),
            vehicleAttachments: this.attachments.list(businessId, 'VEHICLE', id),
            orders: this.orders.list(businessId, { vehicleId: id, pageSize: 100 }),
            logs: this.vehicles.listMileageLogs(businessId, id),
            customer: this.customersRepo
              .getById(businessId, history.vehicle.customerId)
              .pipe(catchError(() => of(null))),
            catalog: this.catalog.list(businessId).pipe(catchError(() => of([] as ServiceType[]))),
          }).pipe(
            switchMap(({ schedules, vehicleAttachments, orders, logs, customer, catalog }) => {
              if (!orders.items.length) {
                return of({
                  history,
                  schedules,
                  attachments: vehicleAttachments,
                  logs,
                  customer,
                  catalog,
                });
              }
              return forkJoin(
                orders.items.map((order) =>
                  this.attachments
                    .list(businessId, 'SERVICE_ORDER', order.id)
                    .pipe(catchError(() => of([] as Attachment[]))),
                ),
              ).pipe(
                map((lists) => ({
                  history,
                  schedules,
                  attachments: [...vehicleAttachments, ...lists.flat()],
                  logs,
                  customer,
                  catalog,
                })),
              );
            }),
          ),
        ),
        catchError((err: unknown) => {
          this.loadError.set(
            err instanceof Error && err.message ? err.message : VEHICLE_LOAD_ERROR,
          );
          this.breadcrumbs.setCurrentLabel(VEHICLE_NOT_FOUND_LABEL);
          this.documentTitle.setTitle(VEHICLE_NOT_FOUND_TITLE);
          this.loading.set(false);
          return of(null);
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((result) => {
        if (!result) {
          return;
        }
        this.history.set(result.history);
        this.preview.set(null);
        this.breadcrumbs.setCurrentLabel(result.history.vehicle.plate);
        this.documentTitle.setTitle(`${result.history.vehicle.plate} · KONTI`);
        this.schedules.set(result.schedules);
        this.maintenancePanelOpen.set(!!nextOpenSchedule(result.schedules));
        this.attachmentsList.set(result.attachments);
        this.mileageLogs.set(result.logs);
        this.customer.set(result.customer);
        this.serviceTypeNames.set(
          new Map(result.catalog.map((type) => [type.code, type.name] as const)),
        );
        this.loading.set(false);
      });
  }

  /** Abre el panel de mantenimientos antes del scroll del KPI. */
  revealMaintenancePanel(): void {
    this.maintenancePanelOpen.set(true);
  }

  /** Etiqueta de taller para `serviceTypeCode` (catálogo; fallback humanizado). */
  serviceTypeLabel(code: string): string {
    return serviceTypeDisplayName(code, this.serviceTypeNames());
  }

  setTypeFilter(type: VehicleLifeEventType | ''): void {
    this.typeFilter.set(this.typeFilter() === type ? '' : type);
  }

  toggleEvidence(eventId: string): void {
    const next = new Set(this.expandedEvidence());
    if (next.has(eventId)) {
      next.delete(eventId);
    } else {
      next.add(eventId);
    }
    this.expandedEvidence.set(next);
  }

  visibleEvidences(event: VehicleLifeEventView): Attachment[] {
    if (this.expandedEvidence().has(event.item.id)) {
      return event.evidences;
    }
    return event.evidences.slice(0, this.evidencePreview);
  }

  toggleStatus(): void {
    const current = this.vehicle();
    if (!current || this.statusPending()) {
      return;
    }
    this.statusPending.set(true);
    this.vehicleActions
      .changeStatus(current)
      .pipe(
        finalize(() => this.statusPending.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((result) => {
        if (result.outcome === 'updated') {
          this.patchVehicle(result.vehicle);
        }
      });
  }

  private patchVehicle(vehicle: Vehicle): void {
    const current = this.history();
    if (!current) {
      return;
    }
    this.history.set({ ...current, vehicle });
  }

  private buildKpis(): VehicleLifeKpi[] {
    const history = this.history();
    if (!history) {
      return [];
    }
    const kpis: VehicleLifeKpi[] = [];
    const latest = history.items[0];
    if (latest) {
      kpis.push({
        id: 'latest',
        label: 'Último registro',
        value: formatDate(latest.occurredAt, this.dateFormat, this.locale),
        hint: VEHICLE_LIFE_TYPE_LABEL[latest.type],
        target: 'history',
      });
    }
    kpis.push({
      id: 'events',
      label: 'Eventos',
      value: history.items.length.toLocaleString('es-CO'),
      target: 'history',
    });
    const files = evidenceCount(this.events());
    kpis.push({
      id: 'evidences',
      label: 'Evidencias',
      value: files.toLocaleString('es-CO'),
      target: 'history',
    });
    const next = this.nextSchedule();
    if (next) {
      const due =
        next.nextDueMileage != null
          ? `${next.nextDueMileage.toLocaleString('es-CO')} km`
          : next.nextDueDate
            ? formatDate(next.nextDueDate, this.dateFormat, this.locale)
            : this.statusLabel[next.status];
      kpis.push({
        id: 'next-maint',
        label: 'Próximo mantenimiento',
        value: due,
        hint: this.serviceTypeLabel(next.serviceTypeCode),
        target: 'maintenance',
      });
    }
    return kpis;
  }
}
