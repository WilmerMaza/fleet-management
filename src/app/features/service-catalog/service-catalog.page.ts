/**
 * Catálogo de tipos de servicio — shared UI Fleet.
 *
 * El alta sigue en la tarjeta de la página. El descarte pregunta solo si hay
 * cambios. El filtro es en cliente; la recarga tras crear deja la tabla
 * montada si ya había datos.
 */
import { Component, computed, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { finalize } from 'rxjs/operators';
import { AuthService } from '../../core/auth/auth.service';
import { PermissionService } from '../../core/permissions/permission.service';
import { FleetPermission } from '../../core/permissions/permissions';
import { SERVICE_CATALOG_REPOSITORY } from '../../data-access/tokens/repositories.tokens';
import { ServiceType } from '../../data-access/models';
import { CUSTOMER_DISCARD_CONFIRM } from '../customers/constants/customer-form.constants';
import { FleetDialogService } from '../../shared/dialogs/fleet-dialog.service';
import { FleetEmptyStateComponent } from '../../shared/empty-state/fleet-empty-state';
import { FleetErrorStateComponent } from '../../shared/error-state/fleet-error-state';
import {
  FleetFilterControl,
  FleetFilterValues,
  hasActiveFilters,
} from '../../shared/filters/fleet-filters.models';
import { FleetFiltersComponent } from '../../shared/filters/fleet-filters';
import { FleetPageHeaderComponent } from '../../shared/page-header/fleet-page-header';
import { FleetSkeletonComponent } from '../../shared/skeleton/fleet-skeleton';
import { FleetTableColumn } from '../../shared/table/fleet-table.models';
import { FleetTableComponent } from '../../shared/table/fleet-table';
import { FleetToastService } from '../../shared/toast/fleet-toast.service';

@Component({
  selector: 'app-service-catalog-page',
  imports: [
    MatButtonModule,
    MatIconModule,
    MatProgressBarModule,
    ReactiveFormsModule,
    FleetPageHeaderComponent,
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
  private readonly dialogs = inject(FleetDialogService);
  private readonly destroyRef = inject(DestroyRef);
  private openedForm: ReturnType<ServiceCatalogPage['form']['getRawValue']> | null = null;
  private discardOpen = false;

  readonly items = signal<ServiceType[]>([]);
  readonly loading = signal(true);
  readonly loaded = signal(false);
  readonly loadError = signal<string | null>(null);
  readonly showForm = signal(false);
  readonly formError = signal<string | null>(null);
  readonly filterValues = signal<FleetFilterValues>({ search: '', status: '' });

  readonly canWrite = computed(() => this.permissions.can(FleetPermission.ServiceCatalogWrite));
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
    () => this.loaded() && !this.loadError() && this.filteredItems().length === 0,
  );
  readonly reloading = computed(() => this.loading() && this.loaded());
  readonly resultSummary = computed(() => {
    if (!this.loaded() || this.loadError()) {
      return null;
    }
    const total = this.filteredItems().length;
    return `${total.toLocaleString('es-CO')} ${total === 1 ? 'tipo' : 'tipos'}`;
  });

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
      cellClass: (s) => (s.status === 'ACTIVE' ? 'tone-ok' : 'tone-muted'),
    },
    {
      key: 'suggestions',
      header: 'Sugerencias',
      value: () => 'Productos',
      link: (service) => ['/app/service-catalog', service.id],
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

  openCreate(): void {
    if (!this.showForm()) {
      this.formError.set(null);
      this.openedForm = { ...this.form.getRawValue() };
    }
    this.showForm.set(true);
  }

  closeCreate(): void {
    if (this.discardOpen) {
      return;
    }
    if (!this.formHasChanges()) {
      this.hideCreate();
      return;
    }
    this.discardOpen = true;
    this.dialogs
      .confirm(CUSTOMER_DISCARD_CONFIRM)
      .pipe(
        finalize(() => (this.discardOpen = false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((discard) => {
        if (discard && this.openedForm) {
          this.form.reset(this.openedForm);
          this.hideCreate();
        }
      });
  }

  onCreateEscape(event: Event): void {
    event.stopPropagation();
    this.closeCreate();
  }

  reload(): void {
    this.loading.set(true);
    this.loadError.set(null);
    this.repo.list(this.auth.businessId()).subscribe({
      next: (items) => {
        this.items.set(items);
        this.loaded.set(true);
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
          this.hideCreate();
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

  private formHasChanges(): boolean {
    return (
      this.openedForm != null &&
      JSON.stringify(this.form.getRawValue()) !== JSON.stringify(this.openedForm)
    );
  }

  private hideCreate(): void {
    this.showForm.set(false);
    this.formError.set(null);
  }
}
