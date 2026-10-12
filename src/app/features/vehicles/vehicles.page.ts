/**
 * Listado de vehículos — shared UI Fleet (filters/table/states).
 */
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { PermissionService } from '../../core/permissions/permission.service';
import { FleetPermission } from '../../core/permissions/permissions';
import {
  CUSTOMER_REPOSITORY,
  VEHICLE_REPOSITORY,
} from '../../data-access/tokens/repositories.tokens';
import { Customer, Vehicle, customerDisplayName } from '../../data-access/models';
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

@Component({
  selector: 'app-vehicles-page',
  imports: [
    ReactiveFormsModule,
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
  private readonly fb = inject(FormBuilder);
  private readonly router = inject(Router);
  private readonly permissions = inject(PermissionService);

  readonly items = signal<Vehicle[]>([]);
  readonly customers = signal<Customer[]>([]);
  readonly loading = signal(true);
  readonly loadError = signal<string | null>(null);
  readonly showForm = signal(false);
  readonly error = signal<string | null>(null);
  readonly filterValues = signal<FleetFilterValues>({ search: '', status: '' });

  readonly canWrite = computed(() => this.permissions.can(FleetPermission.VehiclesWrite));
  readonly filtersActive = computed(() => hasActiveFilters(this.filterValues()));
  readonly isEmpty = computed(() => !this.loading() && !this.loadError() && this.items().length === 0);
  readonly customerName = customerDisplayName;

  readonly filterControls: FleetFilterControl[] = [
    {
      key: 'search',
      label: 'Buscar',
      type: 'text',
      placeholder: 'Placa, marca, VIN…',
    },
    {
      key: 'status',
      label: 'Estado',
      type: 'select',
      options: [
        { value: 'ACTIVE', label: 'Activo' },
        { value: 'INACTIVE', label: 'Inactivo' },
      ],
    },
  ];

  readonly columns: FleetTableColumn<Vehicle>[] = [
    {
      key: 'plate',
      header: 'Placa',
      value: (v) => v.plate,
      className: 'col-name',
    },
    {
      key: 'vehicle',
      header: 'Vehículo',
      value: (v) => `${v.brand} ${v.line}${v.year ? ` ${v.year}` : ''}`,
    },
    {
      key: 'customer',
      header: 'Cliente',
      value: (v) => this.customerLabel(v.customerId),
    },
    {
      key: 'mileage',
      header: 'Km',
      type: 'number',
      value: (v) => v.currentMileage.toLocaleString('es-CO'),
    },
    {
      key: 'status',
      header: 'Estado',
      type: 'badge',
      value: (v) => (v.status === 'ACTIVE' ? 'Activo' : 'Inactivo'),
      cellClass: (v) => (v.status === 'ACTIVE' ? 'tone-ok' : 'tone-warn'),
    },
  ];

  readonly actions: FleetTableAction<Vehicle>[] = [
    { id: 'life', label: 'Hoja de vida' },
  ];

  readonly form = this.fb.nonNullable.group({
    customerId: ['', Validators.required],
    plate: ['', Validators.required],
    brand: ['', Validators.required],
    line: ['', Validators.required],
    year: [2020],
    color: [''],
    fuelType: ['GASOLINA'],
    currentMileage: [0, Validators.required],
    status: ['ACTIVE' as const],
  });

  ngOnInit(): void {
    this.customersRepo.list(this.auth.businessId()).subscribe((res) => this.customers.set(res.items));
    this.reload();
  }

  onFiltersChange(values: FleetFilterValues): void {
    this.filterValues.set(values);
    this.reload();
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
          this.loading.set(false);
        },
        error: (err: Error) => {
          this.loadError.set(err.message || 'No se pudieron cargar los vehículos.');
          this.loading.set(false);
        },
      });
  }

  customerLabel(id: string): string {
    const c = this.customers().find((x) => x.id === id);
    return c ? customerDisplayName(c) : id;
  }

  onAction(event: { action: FleetTableAction<Vehicle>; row: Vehicle }): void {
    if (event.action.id === 'life') {
      void this.router.navigate(['/app/vehicles', event.row.id]);
    }
  }

  onRowClick(row: Vehicle): void {
    void this.router.navigate(['/app/vehicles', row.id]);
  }

  save(): void {
    this.error.set(null);
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.error.set('Completa cliente, placa, marca, línea y kilometraje.');
      return;
    }
    const v = this.form.getRawValue();
    this.repo
      .create(this.auth.businessId(), {
        customerId: v.customerId,
        fleetId: null,
        plate: v.plate,
        brand: v.brand,
        line: v.line,
        year: v.year,
        color: v.color || undefined,
        fuelType: v.fuelType,
        currentMileage: Number(v.currentMileage),
        status: v.status,
      })
      .subscribe({
        next: () => {
          this.showForm.set(false);
          this.reload();
        },
        error: (err: Error) => this.error.set(err.message),
      });
  }
}
