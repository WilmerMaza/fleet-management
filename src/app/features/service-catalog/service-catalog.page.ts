/**
 * Catálogo de tipos de servicio — shared UI Fleet.
 */
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { AuthService } from '../../core/auth/auth.service';
import { PermissionService } from '../../core/permissions/permission.service';
import { FleetPermission } from '../../core/permissions/permissions';
import { SERVICE_CATALOG_REPOSITORY } from '../../data-access/tokens/repositories.tokens';
import { ServiceType } from '../../data-access/models';
import { FleetEmptyStateComponent } from '../../shared/empty-state/fleet-empty-state';
import { FleetErrorStateComponent } from '../../shared/error-state/fleet-error-state';
import {
  FleetFilterControl,
  FleetFilterValues,
  hasActiveFilters,
} from '../../shared/filters/fleet-filters.models';
import { FleetFiltersComponent } from '../../shared/filters/fleet-filters';
import { FleetSkeletonComponent } from '../../shared/skeleton/fleet-skeleton';
import { FleetTableColumn } from '../../shared/table/fleet-table.models';
import { FleetTableComponent } from '../../shared/table/fleet-table';
import { FleetToastService } from '../../shared/toast/fleet-toast.service';

@Component({
  selector: 'app-service-catalog-page',
  imports: [
    ReactiveFormsModule,
    FleetFiltersComponent,
    FleetTableComponent,
    FleetSkeletonComponent,
    FleetEmptyStateComponent,
    FleetErrorStateComponent,
  ],
  templateUrl: './service-catalog.page.html',
  styleUrl: './service-catalog.page.scss',
})
export class ServiceCatalogPage implements OnInit {
  private readonly auth = inject(AuthService);
  private readonly repo = inject(SERVICE_CATALOG_REPOSITORY);
  private readonly fb = inject(FormBuilder);
  private readonly permissions = inject(PermissionService);
  private readonly toast = inject(FleetToastService);

  readonly items = signal<ServiceType[]>([]);
  readonly loading = signal(true);
  readonly loadError = signal<string | null>(null);
  readonly showForm = signal(false);
  readonly formError = signal<string | null>(null);
  readonly filterValues = signal<FleetFilterValues>({ search: '', status: '' });

  readonly canWrite = computed(() =>
    this.permissions.can(FleetPermission.ServiceCatalogWrite),
  );
  readonly filtersActive = computed(() => hasActiveFilters(this.filterValues()));
  readonly filteredItems = computed(() => {
    const f = this.filterValues();
    let list = this.items();
    const q = (f['search'] || '').toLowerCase();
    if (q) {
      list = list.filter(
        (s) =>
          s.code.toLowerCase().includes(q) ||
          s.name.toLowerCase().includes(q) ||
          (s.category ?? '').toLowerCase().includes(q),
      );
    }
    if (f['status']) {
      list = list.filter((s) => s.status === f['status']);
    }
    return list;
  });

  readonly isEmpty = computed(
    () => !this.loading() && !this.loadError() && this.filteredItems().length === 0,
  );

  readonly filterControls: FleetFilterControl[] = [
    {
      key: 'search',
      label: 'Buscar',
      type: 'text',
      placeholder: 'Código, nombre…',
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

  readonly columns: FleetTableColumn<ServiceType>[] = [
    {
      key: 'code',
      header: 'Código',
      value: (s) => s.code,
      className: 'col-name',
    },
    { key: 'name', header: 'Nombre', value: (s) => s.name },
    {
      key: 'category',
      header: 'Categoría',
      value: (s) => s.category || '—',
    },
    {
      key: 'status',
      header: 'Estado',
      type: 'badge',
      value: (s) => (s.status === 'ACTIVE' ? 'Activo' : 'Inactivo'),
      cellClass: (s) => (s.status === 'ACTIVE' ? 'tone-ok' : 'tone-warn'),
    },
  ];

  readonly form = this.fb.nonNullable.group({
    code: ['', Validators.required],
    name: ['', Validators.required],
    category: ['MANTENIMIENTO'],
    description: [''],
    status: ['ACTIVE' as const],
  });

  ngOnInit(): void {
    this.reload();
  }

  onFiltersChange(values: FleetFilterValues): void {
    this.filterValues.set(values);
  }

  reload(): void {
    this.loading.set(true);
    this.loadError.set(null);
    this.repo.list(this.auth.businessId()).subscribe({
      next: (items) => {
        this.items.set(items);
        this.loading.set(false);
      },
      error: (err: Error) => {
        this.loadError.set(err.message || 'No se pudo cargar el catálogo.');
        this.loading.set(false);
      },
    });
  }

  save(): void {
    this.formError.set(null);
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.formError.set('Código y nombre son obligatorios.');
      return;
    }
    const v = this.form.getRawValue();
    this.repo
      .create(this.auth.businessId(), {
        code: v.code,
        name: v.name,
        category: v.category,
        description: v.description || undefined,
        status: v.status,
      })
      .subscribe({
        next: () => {
          this.showForm.set(false);
          this.form.reset({
            code: '',
            name: '',
            category: 'MANTENIMIENTO',
            description: '',
            status: 'ACTIVE',
          });
          this.toast.success('Tipo de servicio creado');
          this.reload();
        },
        error: (err: Error) =>
          this.formError.set(err.message || 'No se pudo crear el tipo de servicio'),
      });
  }
}
