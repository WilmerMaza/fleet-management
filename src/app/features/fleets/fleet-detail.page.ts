/**
 * Consulta de una flota (`/app/fleets/:id`).
 *
 * Cabecera con cliente y estado. Indicadores de `getSummary` (vehículos, no
 * documentos). Tabla de asignados via `VEHICLE_REPOSITORY.list({ fleetId })`.
 * El picker de asignación solo ofrece activos del cliente **sin** flota
 * (`fleetId == null`). Asignar/desasignar viven aquí, no en el listado.
 *
 * Shared elements (KMDS-006): el H1 continúa el nombre del listado (con
 * encabezado provisional mientras carga) y cada placa continúa hacia su hoja
 * de vida.
 *
 * Relacionados: FLEETS_SPEC.md, docs/api-contracts/04-fleets.md.
 */
import { DatePipe } from '@angular/common';
import { Component, computed, DestroyRef, effect, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Title } from '@angular/platform-browser';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { Observable, of, Subject } from 'rxjs';
import { catchError, finalize, map, switchMap, tap } from 'rxjs/operators';
import { AuthService } from '../../core/auth/auth.service';
import { BreadcrumbService } from '../../core/navigation/breadcrumb.service';
import { APP_ROUTES, fleetEditPath, vehicleLifePath } from '../../core/navigation/routes';
import { PermissionService } from '../../core/permissions/permission.service';
import { FleetPermission } from '../../core/permissions/permissions';
import { Fleet, FleetSummary, Paginated, Vehicle } from '../../data-access/models';
import { FLEET_REPOSITORY, VEHICLE_REPOSITORY } from '../../data-access/tokens/repositories.tokens';
import { FleetBadgeComponent } from '../../shared/badge/fleet-badge';
import { FleetEmptyStateComponent } from '../../shared/empty-state/fleet-empty-state';
import { FleetErrorStateComponent } from '../../shared/error-state/fleet-error-state';
import {
  FleetSearchSelectComponent,
  FleetSearchSelectOption,
} from '../../shared/forms/fleet-search-select';
import { FLEET_DATE_TIME_FORMAT } from '../../shared/format/fleet-date-format';
import {
  entityTransitionName,
  injectEntityPreview,
} from '../../shared/motion/fleet-entity-preview';
import { vehicleTransitionName } from '../../shared/motion/fleet-view-transition-name.directive';
import { FleetPageHeaderComponent } from '../../shared/page-header/fleet-page-header';
import { vehicleLifePreviewState } from '../vehicles/utils/vehicle-life-preview';
import { FleetSkeletonComponent } from '../../shared/skeleton/fleet-skeleton';
import {
  FleetTableAction,
  FleetTableColumn,
  FleetTablePageEvent,
} from '../../shared/table/fleet-table.models';
import { FleetTableComponent } from '../../shared/table/fleet-table';
import { FleetLoadErrorComponent } from './components/fleet-load-error';
import {
  FLEET_ASSIGN_PICKER_PAGE_SIZE,
  FLEET_DETAIL_VEHICLES_PAGE_SIZE,
  FLEET_LOAD_ERROR,
  FLEET_NOT_FOUND_LABEL,
  FLEET_NOT_FOUND_TITLE,
  FLEET_VEHICLES_LOAD_ERROR,
} from './constants/fleet-form.constants';
import { FleetActionsService } from './services/fleet-actions.service';

type VehiclesOutcome = { ok: true; page: Paginated<Vehicle> } | { ok: false };
type EligibleOutcome = { ok: true; items: Vehicle[] } | { ok: false };

@Component({
  selector: 'app-fleet-detail-page',
  imports: [
    DatePipe,
    RouterLink,
    ReactiveFormsModule,
    MatButtonModule,
    MatIconModule,
    MatProgressBarModule,
    FleetPageHeaderComponent,
    FleetBadgeComponent,
    FleetSkeletonComponent,
    FleetErrorStateComponent,
    FleetEmptyStateComponent,
    FleetSearchSelectComponent,
    FleetTableComponent,
    FleetLoadErrorComponent,
  ],
  templateUrl: './fleet-detail.page.html',
  styleUrl: './fleet-detail.page.scss',
})
export class FleetDetailPage {
  private readonly route = inject(ActivatedRoute);
  private readonly auth = inject(AuthService);
  private readonly fleetsRepo = inject(FLEET_REPOSITORY);
  private readonly vehiclesRepo = inject(VEHICLE_REPOSITORY);
  private readonly permissions = inject(PermissionService);
  private readonly actions = inject(FleetActionsService);
  private readonly breadcrumbs = inject(BreadcrumbService);
  private readonly documentTitle = inject(Title);
  private readonly destroyRef = inject(DestroyRef);
  private readonly fb = inject(FormBuilder);
  private readonly vehicleRequests = new Subject<number>();
  private readonly eligibleRequests = new Subject<void>();
  private fleetId = '';

  readonly dateTimeFormat = FLEET_DATE_TIME_FORMAT;
  readonly vehiclesPath = APP_ROUTES.vehicles;

  /** Encabezado provisional enviado por el listado; solo mientras carga (KMDS-006). */
  readonly preview = signal(injectEntityPreview('fleet', this.route.snapshot.paramMap.get('id')));
  readonly transitionName = (id: string) => entityTransitionName('fleet', id);

  readonly fleet = signal<Fleet | null>(null);
  readonly summary = signal<FleetSummary | null>(null);
  readonly loading = signal(true);
  readonly loadError = signal<string | null>(null);
  readonly statusPending = signal(false);
  readonly assigning = signal(false);
  readonly unassigningId = signal<string | null>(null);

  readonly vehicles = signal<Paginated<Vehicle> | null>(null);
  readonly vehiclesLoading = signal(false);
  readonly vehiclesError = signal<string | null>(null);

  readonly eligible = signal<Vehicle[] | null>(null);
  readonly eligibleError = signal<string | null>(null);

  readonly assignForm = this.fb.nonNullable.group({
    vehicleId: ['', Validators.required],
  });

  readonly canWrite = computed(() => this.permissions.can(FleetPermission.FleetsWrite));
  readonly canViewVehicles = computed(() => this.permissions.can(FleetPermission.NavVehicles));

  readonly title = computed(() => this.fleet()?.name ?? '');
  readonly description = computed(() => this.fleet()?.customerName ?? null);
  readonly editPath = computed(() => {
    const fleet = this.fleet();
    return fleet ? fleetEditPath(fleet.id) : null;
  });
  readonly statusLabel = computed(() =>
    this.fleet()?.status === 'ACTIVE' ? 'Activa' : 'Inactiva',
  );
  readonly statusTone = computed(() => (this.fleet()?.status === 'ACTIVE' ? 'ok' : 'muted'));
  readonly statusActionLabel = computed(() =>
    this.fleet()?.status === 'ACTIVE' ? 'Inactivar' : 'Activar',
  );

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
  readonly vehicleActions = computed<FleetTableAction<Vehicle>[]>(() =>
    this.canWrite() ? [{ id: 'unassign', label: 'Quitar de la flota', icon: 'link_off' }] : [],
  );
  readonly vehicleRowLabel = (v: Vehicle): string => v.plate;
  readonly vehiclesShowPaginator = computed(() => {
    const page = this.vehicles();
    return !!page && page.total > page.pageSize;
  });
  readonly vehiclesReloading = computed(() => this.vehiclesLoading() && this.vehicles() !== null);
  readonly vehiclesSummary = computed(() => {
    const page = this.vehicles();
    if (!page || this.vehiclesError()) {
      return null;
    }
    return `${page.total.toLocaleString('es-CO')} ${page.total === 1 ? 'vehículo' : 'vehículos'}`;
  });
  readonly eligibleEmpty = computed(() => {
    const items = this.eligible();
    return items !== null && items.length === 0;
  });
  readonly assignSelectOptions = computed<FleetSearchSelectOption[]>(() =>
    (this.eligible() ?? []).map((v) => ({
      value: v.id,
      label: `${v.plate} · ${v.brand} ${v.line}`,
    })),
  );

  constructor() {
    effect(() => {
      if (this.loadError()) {
        this.breadcrumbs.setCurrentLabel(FLEET_NOT_FOUND_LABEL);
        this.documentTitle.setTitle(FLEET_NOT_FOUND_TITLE);
        return;
      }
      const name = this.title();
      this.breadcrumbs.setCurrentLabel(name || null);
      if (name) {
        this.documentTitle.setTitle(`${name} · KONTI`);
      }
    });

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
          this.vehiclesError.set(FLEET_VEHICLES_LOAD_ERROR);
        }
      });

    this.eligibleRequests
      .pipe(
        switchMap(() => this.fetchEligible()),
        takeUntilDestroyed(),
      )
      .subscribe((outcome) => {
        if (outcome.ok) {
          this.eligible.set(outcome.items);
          this.eligibleError.set(null);
        } else {
          this.eligible.set([]);
          this.eligibleError.set('No se pudieron cargar los vehículos disponibles.');
        }
      });

    this.route.paramMap
      .pipe(
        map((params) => params.get('id') ?? ''),
        tap((id) => {
          this.fleetId = id;
          if (this.preview()?.id !== id) {
            this.preview.set(null);
          }
          this.loading.set(true);
          this.loadError.set(null);
          this.fleet.set(null);
          this.summary.set(null);
          this.vehicles.set(null);
          this.eligible.set(null);
          this.assignForm.reset({ vehicleId: '' });
        }),
        switchMap((id) => this.fetchFleet(id)),
        takeUntilDestroyed(),
      )
      .subscribe((loaded) => this.onFleetLoaded(loaded));
  }

  retry(): void {
    this.loading.set(true);
    this.loadError.set(null);
    this.fetchFleet(this.fleetId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((loaded) => this.onFleetLoaded(loaded));
  }

  toggleStatus(): void {
    const current = this.fleet();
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
          this.fleet.set(result.fleet);
        }
      });
  }

  onVehiclesPage(event: FleetTablePageEvent): void {
    this.vehicleRequests.next(event.pageIndex + 1);
  }

  retryVehicles(): void {
    this.vehicleRequests.next(this.vehicles()?.page ?? 1);
  }

  onVehicleAction(event: { action: FleetTableAction<Vehicle>; row: Vehicle }): void {
    if (event.action.id !== 'unassign' || this.unassigningId()) {
      return;
    }
    const fleet = this.fleet();
    if (!fleet) {
      return;
    }
    this.unassigningId.set(event.row.id);
    this.actions
      .unassign(fleet, event.row.plate, event.row.id)
      .pipe(
        finalize(() => this.unassigningId.set(null)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((ok) => {
        if (ok) {
          this.refreshAssignments();
        }
      });
  }

  assign(): void {
    if (this.assigning() || this.assignForm.invalid) {
      this.assignForm.markAllAsTouched();
      return;
    }
    const vehicleId = this.assignForm.controls.vehicleId.value;
    this.assigning.set(true);
    this.actions
      .assign(this.fleetId, vehicleId)
      .pipe(
        finalize(() => this.assigning.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((ok) => {
        if (ok) {
          this.assignForm.reset({ vehicleId: '' });
          this.refreshAssignments();
        }
      });
  }

  private refreshAssignments(): void {
    this.vehicleRequests.next(1);
    this.eligibleRequests.next();
    this.fleetsRepo
      .getSummary(this.auth.businessId(), this.fleetId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (summary) => {
          this.summary.set(summary);
          this.fleet.set(summary.fleet);
        },
      });
  }

  private onFleetLoaded(loaded: { fleet: Fleet; summary: FleetSummary } | null): void {
    this.loading.set(false);
    if (!loaded) {
      return;
    }
    this.fleet.set(loaded.fleet);
    this.summary.set(loaded.summary);
    this.vehicleRequests.next(1);
    if (this.canWrite()) {
      this.eligibleRequests.next();
    }
  }

  private fetchFleet(id: string): Observable<{ fleet: Fleet; summary: FleetSummary } | null> {
    return this.fleetsRepo.getSummary(this.auth.businessId(), id).pipe(
      map((summary) => ({ fleet: summary.fleet, summary })),
      catchError((err: unknown) => {
        this.loadError.set(err instanceof Error && err.message ? err.message : FLEET_LOAD_ERROR);
        return of(null);
      }),
    );
  }

  private fetchVehicles(page: number): Observable<VehiclesOutcome> {
    return this.vehiclesRepo
      .list(this.auth.businessId(), {
        fleetId: this.fleetId,
        page,
        pageSize: FLEET_DETAIL_VEHICLES_PAGE_SIZE,
      })
      .pipe(
        map((result): VehiclesOutcome => ({ ok: true, page: result })),
        catchError(() => of<VehiclesOutcome>({ ok: false })),
      );
  }

  private fetchEligible(): Observable<EligibleOutcome> {
    const customerId = this.fleet()?.customerId;
    if (!customerId) {
      return of({ ok: true, items: [] });
    }
    return this.vehiclesRepo
      .list(this.auth.businessId(), {
        customerId,
        status: 'ACTIVE',
        page: 1,
        pageSize: FLEET_ASSIGN_PICKER_PAGE_SIZE,
      })
      .pipe(
        map((page): EligibleOutcome => ({
          ok: true,
          // Solo sin flota: evita reasignar desde otra y errores de operador.
          items: page.items.filter((v) => v.fleetId == null),
        })),
        catchError(() => of<EligibleOutcome>({ ok: false })),
      );
  }
}
