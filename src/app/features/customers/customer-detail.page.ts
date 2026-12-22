/**
 * Consulta de un cliente (`/app/customers/:id`, DECISIONS.md n.º 12).
 *
 * Carga el cliente con `getById` y sus vehículos con
 * `VEHICLE_REPOSITORY.list({ customerId })` (relación real `Vehicle.customerId`,
 * DC-3). Si la carga falla, la página muestra su propio H1 con "Volver a
 * clientes" como acción principal (AU-N1).
 *
 * Cabecera: nombre (H1), estado junto al nombre en el slot `fleetHeaderMeta`
 * (AU-D1) y "Tipo · Documento" como subtítulo. Con `CustomersWrite`, la acción
 * secundaria Inactivar/Activar va antes de la primaria "Editar", que enlaza a
 * la página de edición. El botón de estado es un único elemento con etiqueta
 * dinámica y `disabled` nativo mientras la petición está en curso (AU-A1;
 * sin `update` duplicados).
 *
 * Datos: una tarjeta con dos grupos, Identificación y Contacto, sin repetir
 * el tipo de cliente (ya está en el subtítulo, AU-D2/AU-D3); teléfono y correo
 * enlazan a `tel:` / `mailto:`; los vacíos se anuncian como "Sin registrar"
 * (AU-D5). Las fechas de registro van en un pie compacto con `<time>` (AU-D6,
 * AU-D7).
 *
 * Vehículos: tubería con `switchMap` (descarta páginas obsoletas) y barra de
 * recarga con `aria-busy` (AU-V4); anchos mínimos para que la tabla haga
 * scroll en móvil en lugar de truncar la placa (AU-V1); la placa es la única
 * vía a la hoja de vida, sin columna de acciones duplicada (AU-V2). Con
 * `VehiclesWrite`, CTA "Agregar vehículo" en cabecera y vacío →
 * `/app/vehicles/new?customerId=` (cliente precargado).
 *
 * El nombre del cliente sustituye a "Cliente" en los breadcrumbs y en
 * `document.title` (`{nombre} · KONTI`). Si la carga falla, el rastro dice
 * "No encontrado" y el título aclara que el cliente no está disponible
 * (AU-N1b / AU-N3). Las órdenes por cliente no se muestran: el repositorio
 * de órdenes no filtra por cliente (bloqueo B5).
 *
 * Shared elements (KMDS-006): el H1 continúa el nombre del listado (con
 * encabezado provisional desde el `state` mientras carga) y la placa de cada
 * vehículo continúa hacia el H1 de su hoja de vida.
 *
 * Relacionados: services/customer-actions.service.ts, utils/customer-format.ts,
 * CUSTOMERS_CRUD_AUDIT.md (sección 4).
 */
import { DatePipe } from '@angular/common';
import { Component, computed, DestroyRef, effect, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Title } from '@angular/platform-browser';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { Observable, of, Subject } from 'rxjs';
import { catchError, finalize, map, switchMap, tap } from 'rxjs/operators';
import { AuthService } from '../../core/auth/auth.service';
import { BreadcrumbService } from '../../core/navigation/breadcrumb.service';
import {
  APP_ROUTES,
  customerEditPath,
  vehicleLifePath,
  vehicleNewPath,
} from '../../core/navigation/routes';
import { PermissionService } from '../../core/permissions/permission.service';
import { FleetPermission } from '../../core/permissions/permissions';
import { Customer, customerDisplayName, Paginated, Vehicle } from '../../data-access/models';
import {
  CUSTOMER_REPOSITORY,
  VEHICLE_REPOSITORY,
} from '../../data-access/tokens/repositories.tokens';
import { FleetBadgeComponent } from '../../shared/badge/fleet-badge';
import { FleetEmptyStateComponent } from '../../shared/empty-state/fleet-empty-state';
import { FleetErrorStateComponent } from '../../shared/error-state/fleet-error-state';
import { FLEET_DATE_TIME_FORMAT } from '../../shared/format/fleet-date-format';
import {
  entityTransitionName,
  injectEntityPreview,
} from '../../shared/motion/fleet-entity-preview';
import { vehicleTransitionName } from '../../shared/motion/fleet-view-transition-name.directive';
import { FleetPageHeaderComponent } from '../../shared/page-header/fleet-page-header';
import { vehicleLifePreviewState } from '../vehicles/utils/vehicle-life-preview';
import { FleetSkeletonComponent } from '../../shared/skeleton/fleet-skeleton';
import { FleetTableColumn, FleetTablePageEvent } from '../../shared/table/fleet-table.models';
import { FleetTableComponent } from '../../shared/table/fleet-table';
import { CustomerLoadErrorComponent } from './components/customer-load-error/customer-load-error';
import {
  CUSTOMER_LOAD_ERROR,
  CUSTOMER_NOT_FOUND_LABEL,
  CUSTOMER_NOT_FOUND_TITLE,
} from './constants/customer-form.constants';
import { CustomerActionsService } from './services/customer-actions.service';
import {
  customerDocumentLabel,
  customerStatusLabel,
  customerStatusTone,
  customerTypeLabel,
} from './utils/customer-format';

interface CustomerDetailField {
  label: string;
  /** `null` = sin registrar. */
  value: string | null;
  href?: string;
  wide?: boolean;
}

interface CustomerDetailGroup {
  id: string;
  title: string;
  fields: CustomerDetailField[];
}

type VehiclesOutcome = { ok: true; page: Paginated<Vehicle> } | { ok: false };

const CUSTOMER_VEHICLES_LOAD_ERROR = 'No se pudieron cargar los vehículos del cliente.';

@Component({
  selector: 'app-customer-detail-page',
  imports: [
    DatePipe,
    RouterLink,
    MatButtonModule,
    MatIconModule,
    MatProgressBarModule,
    FleetPageHeaderComponent,
    FleetBadgeComponent,
    FleetSkeletonComponent,
    FleetErrorStateComponent,
    FleetEmptyStateComponent,
    FleetTableComponent,
    CustomerLoadErrorComponent,
  ],
  templateUrl: './customer-detail.page.html',
  styleUrl: './customer-detail.page.scss',
})
export class CustomerDetailPage {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly auth = inject(AuthService);
  private readonly customers = inject(CUSTOMER_REPOSITORY);
  private readonly vehiclesRepo = inject(VEHICLE_REPOSITORY);
  private readonly permissions = inject(PermissionService);
  private readonly actions = inject(CustomerActionsService);
  private readonly breadcrumbs = inject(BreadcrumbService);
  private readonly documentTitle = inject(Title);
  private readonly destroyRef = inject(DestroyRef);
  private readonly vehicleRequests = new Subject<number>();
  private customerId = '';

  readonly dateTimeFormat = FLEET_DATE_TIME_FORMAT;
  readonly vehiclesNewPath = APP_ROUTES.vehiclesNew;

  /** Encabezado provisional enviado por el listado; solo mientras carga (KMDS-006). */
  readonly preview = signal(
    injectEntityPreview('customer', this.route.snapshot.paramMap.get('id')),
  );
  readonly transitionName = (id: string) => entityTransitionName('customer', id);

  readonly customer = signal<Customer | null>(null);
  readonly loading = signal(true);
  readonly loadError = signal<string | null>(null);
  readonly statusPending = signal(false);

  readonly vehicles = signal<Paginated<Vehicle> | null>(null);
  readonly vehiclesLoading = signal(false);
  readonly vehiclesError = signal<string | null>(null);

  readonly canWrite = computed(() => this.permissions.can(FleetPermission.CustomersWrite));
  readonly canWriteVehicles = computed(() => this.permissions.can(FleetPermission.VehiclesWrite));
  readonly canViewVehicles = computed(() => this.permissions.can(FleetPermission.NavVehicles));

  readonly title = computed(() => {
    const c = this.customer();
    return c ? customerDisplayName(c) : '';
  });
  readonly description = computed(() => {
    const c = this.customer();
    return c ? `${customerTypeLabel(c)} · ${customerDocumentLabel(c)}` : null;
  });
  readonly editPath = computed(() => {
    const c = this.customer();
    return c ? customerEditPath(c.id) : null;
  });
  readonly statusLabel = computed(() => {
    const c = this.customer();
    return c ? customerStatusLabel(c) : '';
  });
  readonly statusTone = computed(() => {
    const c = this.customer();
    return c ? customerStatusTone(c) : 'neutral';
  });
  readonly statusActionLabel = computed(() =>
    this.customer()?.status === 'ACTIVE' ? 'Inactivar' : 'Activar',
  );
  readonly groups = computed(() => {
    const c = this.customer();
    return c ? this.buildGroups(c) : [];
  });

  readonly vehicleColumns = computed<FleetTableColumn<Vehicle>[]>(() => {
    const linkable = this.canViewVehicles();
    return [
      {
        key: 'plate',
        header: 'Placa',
        value: (v) => v.plate,
        className: 'col-plate',
        minWidth: '7rem',
        link: linkable ? (v) => vehicleLifePath(v.id) : undefined,
        linkState: linkable ? (v) => vehicleLifePreviewState(v) : undefined,
        viewTransitionName: linkable ? (v) => vehicleTransitionName(v.id) : undefined,
        card: 'title',
      },
      {
        key: 'vehicle',
        header: 'Vehículo',
        value: (v) => `${v.brand} ${v.line}${v.year ? ` ${v.year}` : ''}`,
        minWidth: '13rem',
        card: 'meta',
      },
      {
        key: 'mileage',
        header: 'Kilometraje',
        type: 'number',
        value: (v) => `${v.currentMileage.toLocaleString('es-CO')} km`,
        minWidth: '8rem',
        card: 'meta',
      },
      {
        key: 'status',
        header: 'Estado',
        type: 'badge',
        value: (v) => (v.status === 'ACTIVE' ? 'Activo' : 'Inactivo'),
        cellClass: (v) => (v.status === 'ACTIVE' ? 'tone-ok' : 'tone-muted'),
        minWidth: '7rem',
        card: 'badge',
      },
    ];
  });
  readonly vehicleRowLabel = (v: Vehicle): string => v.plate;
  readonly vehiclesShowPaginator = computed(() => {
    const page = this.vehicles();
    return !!page && page.total > page.pageSize;
  });
  readonly vehiclesReloading = computed(() => this.vehiclesLoading() && this.vehicles() !== null);
  /** Conteo real (`total` de la respuesta); vacío mientras carga o con error. */
  readonly vehiclesSummary = computed(() => {
    const page = this.vehicles();
    if (!page || this.vehiclesError()) {
      return null;
    }
    return `${page.total.toLocaleString('es-CO')} ${page.total === 1 ? 'vehículo' : 'vehículos'}`;
  });

  constructor() {
    effect(() => {
      if (this.loadError()) {
        this.breadcrumbs.setCurrentLabel(CUSTOMER_NOT_FOUND_LABEL);
        this.documentTitle.setTitle(CUSTOMER_NOT_FOUND_TITLE);
        return;
      }
      const name = this.title();
      this.breadcrumbs.setCurrentLabel(name || null);
      if (name) {
        this.documentTitle.setTitle(`${name} · KONTI`);
      }
    });

    // Vehículos primero: `getById` síncrono (tests) emite antes del siguiente
    // `subscribe` y `Subject` no recuerda el `next`.
    this.vehicleRequests
      .pipe(
        tap(() => {
          this.vehiclesLoading.set(true);
          this.vehiclesError.set(null);
        }),
        switchMap((page) => this.fetchVehicles(page)),
        takeUntilDestroyed(),
      )
      .subscribe((outcome) => {
        this.vehiclesLoading.set(false);
        if (outcome.ok) {
          this.vehicles.set(outcome.page);
        } else {
          this.vehiclesError.set(CUSTOMER_VEHICLES_LOAD_ERROR);
        }
      });

    this.route.paramMap
      .pipe(
        map((params) => params.get('id') ?? ''),
        tap((id) => {
          this.customerId = id;
          if (this.preview()?.id !== id) {
            this.preview.set(null);
          }
          this.loading.set(true);
          this.loadError.set(null);
          this.customer.set(null);
          this.vehicles.set(null);
        }),
        switchMap((id) => this.fetchCustomer(id)),
        takeUntilDestroyed(),
      )
      .subscribe((customer) => this.onCustomerLoaded(customer));
  }

  retry(): void {
    this.loading.set(true);
    this.loadError.set(null);
    this.fetchCustomer(this.customerId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((customer) => this.onCustomerLoaded(customer));
  }

  toggleStatus(): void {
    const current = this.customer();
    if (!current || this.statusPending()) {
      return;
    }
    this.statusPending.set(true);
    this.actions
      .changeStatus(current)
      .pipe(
        finalize(() => this.statusPending.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((result) => {
        if (result.outcome === 'updated') {
          this.customer.set(result.customer);
        }
      });
  }

  onVehiclesPage(event: FleetTablePageEvent): void {
    this.vehicleRequests.next(event.pageIndex + 1);
  }

  retryVehicles(): void {
    this.vehicleRequests.next(this.vehicles()?.page ?? 1);
  }

  /** CTA del vacío: misma ruta que el botón de cabecera (`?customerId=`). */
  goNewVehicle(): void {
    const id = this.customer()?.id;
    if (id) {
      void this.router.navigateByUrl(vehicleNewPath(id));
    }
  }

  private onCustomerLoaded(customer: Customer | null): void {
    this.loading.set(false);
    if (customer) {
      this.customer.set(customer);
      this.vehicleRequests.next(1);
    }
  }

  private fetchCustomer(id: string): Observable<Customer | null> {
    return this.customers.getById(this.auth.businessId(), id).pipe(
      catchError((err: unknown) => {
        this.loadError.set(err instanceof Error && err.message ? err.message : CUSTOMER_LOAD_ERROR);
        return of(null);
      }),
    );
  }

  private fetchVehicles(page: number): Observable<VehiclesOutcome> {
    return this.vehiclesRepo
      .list(this.auth.businessId(), { customerId: this.customerId, page })
      .pipe(
        map((result): VehiclesOutcome => ({ ok: true, page: result })),
        catchError(() => of<VehiclesOutcome>({ ok: false })),
      );
  }

  private buildGroups(c: Customer): CustomerDetailGroup[] {
    const text = (value?: string) => value?.trim() || null;
    const phone = text(c.phone);
    const email = text(c.email);
    const identification: CustomerDetailField[] =
      c.type === 'PERSON'
        ? [
            { label: 'Nombres', value: text(c.firstName) },
            { label: 'Apellidos', value: text(c.lastName) },
            {
              label: 'Documento',
              value: c.documentNumber ? text(customerDocumentLabel(c)) : null,
            },
          ]
        : [
            { label: 'Razón social', value: text(c.legalName) },
            { label: 'Nombre comercial', value: text(c.tradeName) },
            { label: 'NIT', value: text(c.nit) },
          ];
    const contact: CustomerDetailField[] = [
      ...(c.type === 'COMPANY'
        ? [{ label: 'Persona de contacto', value: text(c.contactName) }]
        : []),
      {
        label: 'Teléfono',
        value: phone,
        href: phone ? `tel:${phone.replace(/\s+/g, '')}` : undefined,
      },
      { label: 'Correo electrónico', value: email, href: email ? `mailto:${email}` : undefined },
      { label: 'Dirección', value: text(c.address), wide: true },
    ];
    return [
      { id: 'identification', title: 'Identificación', fields: identification },
      { id: 'contact', title: 'Contacto', fields: contact },
    ];
  }
}
