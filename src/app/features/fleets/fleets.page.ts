/**
 * Flotas — listado shared UI + panel de resumen al seleccionar.
 */
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { AuthService } from '../../core/auth/auth.service';
import { PermissionService } from '../../core/permissions/permission.service';
import { FleetPermission } from '../../core/permissions/permissions';
import {
  CUSTOMER_REPOSITORY,
  FLEET_REPOSITORY,
  VEHICLE_REPOSITORY,
} from '../../data-access/tokens/repositories.tokens';
import { Customer, Fleet, FleetSummary, Vehicle, customerDisplayName } from '../../data-access/models';
import { FleetEmptyStateComponent } from '../../shared/empty-state/fleet-empty-state';
import { FleetErrorStateComponent } from '../../shared/error-state/fleet-error-state';
import {
  FleetFilterControl,
  FleetFilterValues,
  hasActiveFilters,
} from '../../shared/filters/fleet-filters.models';
import { FleetFiltersComponent } from '../../shared/filters/fleet-filters';
import { FleetSkeletonComponent } from '../../shared/skeleton/fleet-skeleton';
import {
  FleetTableAction,
  FleetTableColumn,
} from '../../shared/table/fleet-table.models';
import { FleetTableComponent } from '../../shared/table/fleet-table';
import { FleetToastService } from '../../shared/toast/fleet-toast.service';

@Component({
  selector: 'app-fleets-page',
  imports: [
    ReactiveFormsModule,
    FleetFiltersComponent,
    FleetTableComponent,
    FleetSkeletonComponent,
    FleetEmptyStateComponent,
    FleetErrorStateComponent,
  ],
  templateUrl: './fleets.page.html',
  styleUrl: './fleets.page.scss',
})
export class FleetsPage implements OnInit {
  private readonly auth = inject(AuthService);
  private readonly fleetsRepo = inject(FLEET_REPOSITORY);
  private readonly customersRepo = inject(CUSTOMER_REPOSITORY);
  private readonly vehiclesRepo = inject(VEHICLE_REPOSITORY);
  private readonly fb = inject(FormBuilder);
  private readonly permissions = inject(PermissionService);
  private readonly toast = inject(FleetToastService);

  readonly fleets = signal<Fleet[]>([]);
  readonly customers = signal<Customer[]>([]);
  readonly vehicles = signal<Vehicle[]>([]);
  readonly summary = signal<FleetSummary | null>(null);
  readonly selectedFleetId = signal<string | null>(null);
  readonly loading = signal(true);
  readonly loadError = signal<string | null>(null);
  readonly showForm = signal(false);
  readonly formError = signal<string | null>(null);
  readonly filterValues = signal<FleetFilterValues>({ search: '' });
  readonly customerName = customerDisplayName;

  readonly canWrite = computed(() => this.permissions.can(FleetPermission.FleetsWrite));
  readonly filtersActive = computed(() => hasActiveFilters(this.filterValues()));
  readonly isEmpty = computed(() => !this.loading() && !this.loadError() && this.filteredFleets().length === 0);

  readonly filteredFleets = computed(() => {
    const q = (this.filterValues()['search'] || '').toLowerCase();
    if (!q) return this.fleets();
    return this.fleets().filter(
      (f) =>
        f.name.toLowerCase().includes(q) ||
        this.customerLabel(f.customerId).toLowerCase().includes(q),
    );
  });

  readonly filterControls: FleetFilterControl[] = [
    {
      key: 'search',
      label: 'Buscar',
      type: 'text',
      placeholder: 'Nombre de flota o cliente…',
    },
  ];

  readonly columns: FleetTableColumn<Fleet>[] = [
    {
      key: 'name',
      header: 'Flota',
      value: (f) => f.name,
      className: 'col-name',
    },
    {
      key: 'customer',
      header: 'Cliente',
      value: (f) => this.customerLabel(f.customerId),
    },
    {
      key: 'status',
      header: 'Estado',
      type: 'badge',
      value: (f) => (f.status === 'ACTIVE' ? 'Activa' : 'Inactiva'),
      cellClass: (f) => (f.status === 'ACTIVE' ? 'tone-ok' : 'tone-warn'),
    },
  ];

  readonly actions: FleetTableAction<Fleet>[] = [{ id: 'view', label: 'Ver' }];

  readonly form = this.fb.nonNullable.group({
    customerId: ['', Validators.required],
    name: ['', Validators.required],
    description: [''],
    status: ['ACTIVE' as const],
  });

  readonly assignForm = this.fb.nonNullable.group({
    vehicleId: ['', Validators.required],
  });

  ngOnInit(): void {
    const businessId = this.auth.businessId();
    this.customersRepo.list(businessId).subscribe((r) => this.customers.set(r.items));
    this.vehiclesRepo.list(businessId).subscribe((r) => this.vehicles.set(r.items));
    this.reload();
  }

  onFiltersChange(values: FleetFilterValues): void {
    this.filterValues.set(values);
  }

  reload(): void {
    this.loading.set(true);
    this.loadError.set(null);
    this.fleetsRepo.list(this.auth.businessId()).subscribe({
      next: (r) => {
        this.fleets.set(r.items);
        this.loading.set(false);
      },
      error: (err: Error) => {
        this.loadError.set(err.message || 'No se pudieron cargar las flotas.');
        this.loading.set(false);
      },
    });
  }

  customerLabel(id: string): string {
    const c = this.customers().find((x) => x.id === id);
    return c ? customerDisplayName(c) : id;
  }

  selectFleet(id: string): void {
    this.selectedFleetId.set(id);
    this.fleetsRepo.getSummary(this.auth.businessId(), id).subscribe((s) => this.summary.set(s));
  }

  onAction(event: { action: FleetTableAction<Fleet>; row: Fleet }): void {
    if (event.action.id === 'view') {
      this.selectFleet(event.row.id);
    }
  }

  onRowClick(row: Fleet): void {
    this.selectFleet(row.id);
  }

  save(): void {
    this.formError.set(null);
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.formError.set('Completa cliente y nombre de la flota.');
      return;
    }
    const v = this.form.getRawValue();
    this.fleetsRepo
      .create(this.auth.businessId(), {
        customerId: v.customerId,
        name: v.name,
        description: v.description || undefined,
        status: v.status,
      })
      .subscribe({
        next: () => {
          this.showForm.set(false);
          this.form.reset({ customerId: '', name: '', description: '', status: 'ACTIVE' });
          this.toast.success('Flota creada');
          this.reload();
        },
        error: (err: Error) => this.formError.set(err.message || 'No se pudo crear la flota'),
      });
  }

  assign(): void {
    const fleetId = this.selectedFleetId();
    if (!fleetId || this.assignForm.invalid) {
      this.assignForm.markAllAsTouched();
      return;
    }
    this.fleetsRepo
      .assignVehicle(this.auth.businessId(), fleetId, this.assignForm.controls.vehicleId.value)
      .subscribe({
        next: () => {
          this.vehiclesRepo.list(this.auth.businessId()).subscribe((r) => this.vehicles.set(r.items));
          this.selectFleet(fleetId);
          this.toast.success('Vehículo asignado a la flota');
        },
        error: (err: Error) => this.toast.error(err.message || 'No se pudo asignar'),
      });
  }

  fleetVehicles(): Vehicle[] {
    const id = this.selectedFleetId();
    return this.vehicles().filter((v) => v.fleetId === id);
  }
}
