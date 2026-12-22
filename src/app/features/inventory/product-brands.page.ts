/**
 * Administración de marcas de producto (catálogo independiente).
 */
import { Component, computed, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { finalize } from 'rxjs/operators';
import { AuthService } from '../../core/auth/auth.service';
import { PermissionService } from '../../core/permissions/permission.service';
import { FleetPermission } from '../../core/permissions/permissions';
import { ProductBrand } from '../../data-access/models';
import { PRODUCT_CATALOG_REPOSITORY } from '../../data-access/tokens/repositories.tokens';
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
import { FleetTableAction, FleetTableColumn } from '../../shared/table/fleet-table.models';
import { FleetTableComponent } from '../../shared/table/fleet-table';
import { FleetToastService } from '../../shared/toast/fleet-toast.service';
import { InventorySettingsNavComponent } from './components/inventory-settings-nav/inventory-settings-nav';
import { buildProductBrandFieldsPayload } from './utils/product-catalog-form-payload';

type FormMode = 'create' | 'edit';

@Component({
  selector: 'app-product-brands-page',
  imports: [
    ReactiveFormsModule,
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatProgressBarModule,
    MatProgressSpinnerModule,
    FleetPageHeaderComponent,
    InventorySettingsNavComponent,
    FleetFiltersComponent,
    FleetTableComponent,
    FleetSkeletonComponent,
    FleetEmptyStateComponent,
    FleetErrorStateComponent,
  ],
  templateUrl: './product-brands.page.html',
  styleUrl: './product-brands.page.scss',
})
export class ProductBrandsPage implements OnInit {
  private readonly auth = inject(AuthService);
  private readonly repo = inject(PRODUCT_CATALOG_REPOSITORY);
  private readonly fb = inject(FormBuilder);
  private readonly permissions = inject(PermissionService);
  private readonly toast = inject(FleetToastService);
  private readonly dialogs = inject(FleetDialogService);
  private readonly destroyRef = inject(DestroyRef);

  readonly canWrite = computed(() => this.permissions.can(FleetPermission.InventoryBrandsWrite));

  readonly items = signal<ProductBrand[]>([]);
  readonly loading = signal(true);
  readonly loaded = signal(false);
  readonly loadError = signal<string | null>(null);
  readonly showForm = signal(false);
  readonly formMode = signal<FormMode>('create');
  readonly editingId = signal<string | null>(null);
  readonly saving = signal(false);
  readonly formError = signal<string | null>(null);
  readonly filterValues = signal<FleetFilterValues>({ search: '', status: '' });

  readonly form = this.fb.group({
    name: this.fb.nonNullable.control('', Validators.required),
    description: this.fb.nonNullable.control(''),
  });

  readonly filterControls: FleetFilterControl[] = [
    { key: 'search', label: 'Buscar', type: 'text', placeholder: 'Nombre…' },
    {
      key: 'status',
      label: 'Estado',
      type: 'select',
      options: [
        { value: 'active', label: 'Activas' },
        { value: 'inactive', label: 'Inactivas' },
      ],
    },
  ];

  readonly filtered = computed(() => {
    const f = this.filterValues();
    let rows = this.items();
    const q = (f['search'] || '').trim().toLowerCase();
    if (q) rows = rows.filter((b) => b.name.toLowerCase().includes(q));
    if (f['status'] === 'active') rows = rows.filter((b) => b.isActive);
    if (f['status'] === 'inactive') rows = rows.filter((b) => !b.isActive);
    return rows;
  });

  readonly filtersActive = computed(() => hasActiveFilters(this.filterValues()));
  readonly empty = computed(
    () => this.loaded() && !this.loadError() && this.filtered().length === 0,
  );
  readonly reloading = computed(() => this.loading() && this.loaded());
  readonly formTitle = computed(() =>
    this.formMode() === 'edit' ? 'Editar marca' : 'Nueva marca',
  );
  readonly brandRowLabel = (b: ProductBrand) => b.name;

  readonly columns: FleetTableColumn<ProductBrand>[] = [
    { key: 'name', header: 'Marca', value: (b) => b.name, minWidth: '10rem', card: 'title' },
    {
      key: 'description',
      header: 'Descripción',
      value: (b) => b.description?.trim() || '—',
      minWidth: '12rem',
    },
    {
      key: 'products',
      card: 'meta',
      header: 'Productos',
      type: 'number',
      value: (b) => (b.productCount ?? 0).toLocaleString('es-CO'),
    },
    {
      key: 'status',
      card: 'badge',
      header: 'Estado',
      type: 'badge',
      value: (b) => (b.isActive ? 'Activa' : 'Inactiva'),
      cellClass: (b) => (b.isActive ? 'tone-ok' : 'tone-neutral'),
    },
  ];

  readonly actions: FleetTableAction<ProductBrand>[] = [
    {
      id: 'edit',
      label: 'Editar',
      icon: 'edit',
      visible: () => this.canWrite(),
    },
    {
      id: 'toggle',
      label: 'Activar / desactivar',
      icon: 'toggle_on',
      visible: () => this.canWrite(),
    },
  ];

  ngOnInit(): void {
    this.reload();
  }

  reload(): void {
    this.loading.set(true);
    this.loadError.set(null);
    this.repo
      .listBrands(this.auth.businessId())
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (rows) => {
          this.items.set(rows);
          this.loaded.set(true);
          this.loading.set(false);
        },
        error: (err: Error) => {
          this.loadError.set(err.message || 'No se pudieron cargar las marcas.');
          this.loading.set(false);
        },
      });
  }

  onFiltersChange(values: FleetFilterValues): void {
    this.filterValues.set(values);
  }

  openCreate(): void {
    this.formMode.set('create');
    this.editingId.set(null);
    this.form.reset({ name: '', description: '' });
    this.formError.set(null);
    this.showForm.set(true);
  }

  openEdit(row: ProductBrand): void {
    this.formMode.set('edit');
    this.editingId.set(row.id);
    this.form.reset({ name: row.name, description: row.description ?? '' });
    this.formError.set(null);
    this.showForm.set(true);
  }

  closeForm(): void {
    if (!this.saving()) this.showForm.set(false);
  }

  save(): void {
    if (this.saving() || this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const payload = buildProductBrandFieldsPayload(this.form.getRawValue());
    this.saving.set(true);
    this.formError.set(null);
    const businessId = this.auth.businessId();
    const req$ =
      this.formMode() === 'edit' && this.editingId()
        ? this.repo.updateBrand(businessId, this.editingId()!, {
            name: payload.name,
            description: payload.description ?? null,
          })
        : this.repo.createBrand(businessId, {
            name: payload.name,
            description: payload.description,
          });
    req$.pipe(finalize(() => this.saving.set(false))).subscribe({
      next: () => {
        this.toast.success(this.formMode() === 'edit' ? 'Marca actualizada' : 'Marca creada');
        this.showForm.set(false);
        this.reload();
      },
      error: (err: Error) => this.formError.set(err.message || 'No se pudo guardar.'),
    });
  }

  onAction(actionId: string, row: ProductBrand): void {
    if (actionId === 'edit') {
      this.openEdit(row);
      return;
    }
    if (actionId === 'toggle') {
      this.toggleActive(row);
    }
  }

  private toggleActive(row: ProductBrand): void {
    const next = !row.isActive;
    this.dialogs
      .confirm({
        title: next ? '¿Activar marca?' : '¿Desactivar marca?',
        message: next
          ? `Se activará «${row.name}».`
          : `Se desactivará «${row.name}». No se puede si tiene productos asociados.`,
        confirmLabel: next ? 'Activar' : 'Desactivar',
        cancelLabel: 'Cancelar',
        danger: !next,
      })
      .subscribe((ok) => {
        if (!ok) return;
        this.repo.setBrandActive(this.auth.businessId(), row.id, next).subscribe({
          next: () => {
            this.toast.success(next ? 'Marca activada' : 'Marca desactivada');
            this.reload();
          },
          error: (err: Error) => this.toast.error(err.message || 'No se pudo cambiar el estado.'),
        });
      });
  }
}
