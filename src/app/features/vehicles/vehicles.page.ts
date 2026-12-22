/**
 * Listado de vehículos con acceso a alta, hoja de vida, edición e (in)activación.
 *
 * La placa enlaza a la hoja de vida (n.º 22). Alta y edición son páginas
 * (`/app/vehicles/new`, `/app/vehicles/:id/edit`). Inactivar/Activar siguen
 * en la fila vía `VehicleActionsService`. La primera carga usa skeleton; una
 * recarga con datos ya visibles deja la tabla montada. Abrir la hoja de vida
 * (enlace, fila o acción) envía la vista previa del título (KMDS-006).
 *
 * Relacionados: constants/vehicles-list.constants.ts, VEHICLES_SPEC.md.
 */
import { Component, computed, DestroyRef, inject, OnInit, signal, viewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { AuthService } from '../../core/auth/auth.service';
import { APP_ROUTES, vehicleEditPath, vehicleLifePath } from '../../core/navigation/routes';
import { PermissionService } from '../../core/permissions/permission.service';
import { FleetPermission } from '../../core/permissions/permissions';
import { Customer, customerDisplayName, Vehicle } from '../../data-access/models';
import {
  CUSTOMER_REPOSITORY,
  VEHICLE_REPOSITORY,
} from '../../data-access/tokens/repositories.tokens';
import { FleetEmptyStateComponent } from '../../shared/empty-state/fleet-empty-state';
import { FleetErrorStateComponent } from '../../shared/error-state/fleet-error-state';
import { FleetFilterValues, hasActiveFilters } from '../../shared/filters/fleet-filters.models';
import { FleetFiltersComponent } from '../../shared/filters/fleet-filters';
import { FleetPageHeaderComponent } from '../../shared/page-header/fleet-page-header';
import { FleetSkeletonComponent } from '../../shared/skeleton/fleet-skeleton';
import { FleetTableAction } from '../../shared/table/fleet-table.models';
import { FleetTableComponent } from '../../shared/table/fleet-table';
import {
  VEHICLE_EMPTY,
  VEHICLE_FILTER_CONTROLS,
  VEHICLE_LIST_LOAD_ERROR,
  VEHICLE_LIST_SKELETON_ROWS,
  VEHICLE_PAGE_DESCRIPTION,
  VEHICLE_READ_ACTIONS,
  VEHICLE_ROW_ACTIONS,
  VEHICLE_WRITE_ACTIONS,
  vehicleTableColumns,
} from './constants/vehicles-list.constants';
import { VehicleActionsService } from './services/vehicle-actions.service';
import { vehicleLifePreviewState } from './utils/vehicle-life-preview';

@Component({
  selector: 'app-vehicles-page',
  imports: [
    RouterLink,
    MatButtonModule,
    MatIconModule,
    MatProgressBarModule,
    FleetPageHeaderComponent,
    FleetFiltersComponent,
    FleetTableComponent,
    FleetSkeletonComponent,
    FleetEmptyStateComponent,
    FleetErrorStateComponent,
  ],
  templateUrl: './vehicles.page.html',
  styleUrl: './vehicles.page.scss',
})
export class VehiclesPage implements OnInit {
  private readonly auth = inject(AuthService);
  private readonly repo = inject(VEHICLE_REPOSITORY);
  private readonly customersRepo = inject(CUSTOMER_REPOSITORY);
  private readonly router = inject(Router);
  private readonly permissions = inject(PermissionService);
  private readonly actions = inject(VehicleActionsService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly table = viewChild(FleetTableComponent);

  readonly newVehiclePath = APP_ROUTES.vehiclesNew;
  readonly description = VEHICLE_PAGE_DESCRIPTION;
  readonly filterControls = VEHICLE_FILTER_CONTROLS;
  readonly emptyCopy = VEHICLE_EMPTY;
  readonly skeletonRows = VEHICLE_LIST_SKELETON_ROWS;
  readonly rowLabel = (row: Vehicle) => row.plate;

  readonly items = signal<Vehicle[]>([]);
  readonly customers = signal<Customer[]>([]);
  readonly loading = signal(true);
  readonly loaded = signal(false);
  readonly loadError = signal<string | null>(null);
  readonly filterValues = signal<FleetFilterValues>({ search: '', status: '' });

  readonly canWrite = computed(() => this.permissions.can(FleetPermission.VehiclesWrite));
  readonly rowActions = computed(() =>
    this.canWrite() ? VEHICLE_WRITE_ACTIONS : VEHICLE_READ_ACTIONS,
  );
  readonly filtersActive = computed(() => hasActiveFilters(this.filterValues()));
  readonly isEmpty = computed(
    () => this.loaded() && !this.loadError() && this.items().length === 0,
  );
  readonly reloading = computed(() => this.loading() && this.loaded());
  readonly columns = computed(() => vehicleTableColumns((id) => this.customerLabel(id)));
  readonly resultSummary = computed(() => {
    if (!this.loaded() || this.loadError()) {
      return null;
    }
    const total = this.items().length;
    return `${total.toLocaleString('es-CO')} ${total === 1 ? 'vehículo' : 'vehículos'}`;
  });

  ngOnInit(): void {
    this.customersRepo
      .list(this.auth.businessId())
      .subscribe((res) => this.customers.set(res.items));
    this.reload();
  }

  onFiltersChange(values: FleetFilterValues): void {
    this.filterValues.set(values);
    this.reload();
  }

  createVehicle(): void {
    void this.router.navigateByUrl(this.newVehiclePath);
  }

  reload(): void {
    this.loading.set(true);
    this.loadError.set(null);
    const f = this.filterValues();
    this.repo
      .list(this.auth.businessId(), {
        search: f['search'] || undefined,
        status: (f['status'] as Vehicle['status'] | '') || undefined,
      })
      .subscribe({
        next: (res) => {
          this.items.set(res.items);
          this.loaded.set(true);
          this.loading.set(false);
        },
        error: (err: Error) => {
          this.loadError.set(err.message || VEHICLE_LIST_LOAD_ERROR);
          this.loading.set(false);
        },
      });
  }

  customerLabel(id: string): string {
    const customer = this.customers().find((item) => item.id === id);
    return customer ? customerDisplayName(customer) : id;
  }

  onAction(event: { action: FleetTableAction<Vehicle>; row: Vehicle }): void {
    const { action, row } = event;
    switch (action.id) {
      case VEHICLE_ROW_ACTIONS.view:
        this.openLife(row);
        break;
      case VEHICLE_ROW_ACTIONS.edit:
        void this.router.navigateByUrl(vehicleEditPath(row.id));
        break;
      case VEHICLE_ROW_ACTIONS.deactivate:
      case VEHICLE_ROW_ACTIONS.activate:
        this.actions
          .changeStatus(row)
          .pipe(takeUntilDestroyed(this.destroyRef))
          .subscribe((result) => {
            if (result.outcome === 'updated') {
              this.reload();
            } else {
              this.table()?.focusRowActions(row.id);
            }
          });
        break;
    }
  }

  onRowClick(row: Vehicle): void {
    this.openLife(row);
  }

  private openLife(row: Vehicle): void {
    void this.router.navigateByUrl(vehicleLifePath(row.id), {
      state: vehicleLifePreviewState(row),
    });
  }
}
