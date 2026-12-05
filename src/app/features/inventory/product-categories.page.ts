/**
 * Administración de categorías y subcategorías (máx. 2 niveles).
 *
 * Árbol en listado; acciones de fila vía `more_vert` + `MatMenu` (playbook §11).
 */
import { Component, computed, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatMenuModule } from '@angular/material/menu';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { finalize } from 'rxjs/operators';
import { AuthService } from '../../core/auth/auth.service';
import { PermissionService } from '../../core/permissions/permission.service';
import { FleetPermission } from '../../core/permissions/permissions';
import { ProductCategory } from '../../data-access/models';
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
import { FleetToastService } from '../../shared/toast/fleet-toast.service';
import { InventorySettingsNavComponent } from './components/inventory-settings-nav/inventory-settings-nav';
import { buildProductCategoryFieldsPayload } from './utils/product-catalog-form-payload';

type FormMode = 'create-root' | 'create-sub' | 'edit';

@Component({
  selector: 'app-product-categories-page',
  imports: [
    ReactiveFormsModule,
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatMenuModule,
    MatProgressBarModule,
    MatProgressSpinnerModule,
    FleetPageHeaderComponent,
    InventorySettingsNavComponent,
    FleetFiltersComponent,
    FleetSkeletonComponent,
    FleetEmptyStateComponent,
    FleetErrorStateComponent,
  ],
  templateUrl: './product-categories.page.html',
  styleUrl: './product-categories.page.scss',
})
export class ProductCategoriesPage implements OnInit {
  private readonly auth = inject(AuthService);
  private readonly repo = inject(PRODUCT_CATALOG_REPOSITORY);
  private readonly fb = inject(FormBuilder);
  private readonly permissions = inject(PermissionService);
  private readonly toast = inject(FleetToastService);
  private readonly dialogs = inject(FleetDialogService);
  private readonly destroyRef = inject(DestroyRef);

  readonly canWrite = computed(() =>
    this.permissions.can(FleetPermission.InventoryCategoriesWrite),
  );

  readonly items = signal<ProductCategory[]>([]);
  readonly loading = signal(true);
  readonly loaded = signal(false);
  readonly loadError = signal<string | null>(null);
  readonly expanded = signal<Record<string, boolean>>({});
  readonly showForm = signal(false);
  readonly formMode = signal<FormMode>('create-root');
  readonly editingId = signal<string | null>(null);
  readonly parentId = signal<string | null>(null);
  readonly parentName = signal<string | null>(null);
  readonly saving = signal(false);
  readonly formError = signal<string | null>(null);
  readonly filterValues = signal<FleetFilterValues>({ search: '', status: '' });

  readonly form = this.fb.group({
    name: this.fb.nonNullable.control('', Validators.required),
    code: this.fb.nonNullable.control(''),
    description: this.fb.nonNullable.control(''),
  });

  readonly filterControls: FleetFilterControl[] = [
    { key: 'search', label: 'Buscar', type: 'text', placeholder: 'Nombre o código…' },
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
    if (q) {
      rows = rows
        .map((root) => {
          const children = (root.children ?? []).filter(
            (c) => c.name.toLowerCase().includes(q) || (c.code ?? '').toLowerCase().includes(q),
          );
          const rootMatch =
            root.name.toLowerCase().includes(q) || (root.code ?? '').toLowerCase().includes(q);
          if (rootMatch) return root;
          if (children.length) return { ...root, children };
          return null;
        })
        .filter((r): r is ProductCategory => r != null);
    }
    const status = f['status'];
    if (status === 'active' || status === 'inactive') {
      const active = status === 'active';
      rows = rows
        .map((root) => ({
          ...root,
          children: (root.children ?? []).filter((c) => c.isActive === active),
        }))
        .filter((root) => root.isActive === active || (root.children?.length ?? 0) > 0);
    }
    return rows;
  });

  readonly filtersActive = computed(() => hasActiveFilters(this.filterValues()));
  readonly empty = computed(
    () => this.loaded() && !this.loadError() && this.filtered().length === 0,
  );
  readonly reloading = computed(() => this.loading() && this.loaded());
  readonly formTitle = computed(() => {
    switch (this.formMode()) {
      case 'create-sub':
        return `Nueva subcategoría · ${this.parentName() ?? ''}`;
      case 'edit':
        return 'Editar categoría';
      default:
        return 'Nueva categoría';
    }
  });

  ngOnInit(): void {
    this.reload();
  }

  reload(): void {
    this.loading.set(true);
    this.loadError.set(null);
    this.repo
      .listCategories(this.auth.businessId(), { tree: true })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (rows) => {
          this.items.set(rows);
          this.loaded.set(true);
          this.loading.set(false);
        },
        error: (err: Error) => {
          this.loadError.set(err.message || 'No se pudieron cargar las categorías.');
          this.loading.set(false);
        },
      });
  }

  onFiltersChange(values: FleetFilterValues): void {
    this.filterValues.set(values);
  }

  toggle(id: string): void {
    this.expanded.update((map) => ({ ...map, [id]: !map[id] }));
  }

  isExpanded(id: string): boolean {
    return !!this.expanded()[id];
  }

  openCreateRoot(): void {
    this.formMode.set('create-root');
    this.editingId.set(null);
    this.parentId.set(null);
    this.parentName.set(null);
    this.form.reset({ name: '', code: '', description: '' });
    this.formError.set(null);
    this.showForm.set(true);
  }

  openCreateSub(parent: ProductCategory): void {
    this.formMode.set('create-sub');
    this.editingId.set(null);
    this.parentId.set(parent.id);
    this.parentName.set(parent.name);
    this.form.reset({ name: '', code: '', description: '' });
    this.formError.set(null);
    this.showForm.set(true);
    this.expanded.update((map) => ({ ...map, [parent.id]: true }));
  }

  openEdit(row: ProductCategory): void {
    this.formMode.set('edit');
    this.editingId.set(row.id);
    this.parentId.set(row.parentId ?? null);
    this.parentName.set(null);
    this.form.reset({
      name: row.name,
      code: row.code ?? '',
      description: row.description ?? '',
    });
    this.formError.set(null);
    this.showForm.set(true);
  }

  closeForm(): void {
    if (this.saving()) return;
    this.showForm.set(false);
  }

  save(): void {
    if (this.saving() || this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const payload = buildProductCategoryFieldsPayload(this.form.getRawValue());
    this.saving.set(true);
    this.formError.set(null);
    const businessId = this.auth.businessId();
    const mode = this.formMode();
    const req$ =
      mode === 'edit' && this.editingId()
        ? this.repo.updateCategory(businessId, this.editingId()!, {
            name: payload.name,
            code: payload.code ?? null,
            description: payload.description ?? null,
          })
        : this.repo.createCategory(businessId, {
            ...payload,
            parentId: mode === 'create-sub' ? this.parentId() : null,
          });
    req$.pipe(finalize(() => this.saving.set(false))).subscribe({
      next: () => {
        this.toast.success(mode === 'edit' ? 'Categoría actualizada' : 'Categoría creada');
        this.showForm.set(false);
        this.reload();
      },
      error: (err: Error) => this.formError.set(err.message || 'No se pudo guardar.'),
    });
  }

  toggleActive(row: ProductCategory): void {
    if (!this.canWrite()) return;
    const next = !row.isActive;
    const confirm$ = this.dialogs.confirm({
      title: next ? '¿Activar categoría?' : '¿Desactivar categoría?',
      message: next
        ? `Se activará «${row.name}».`
        : `Se desactivará «${row.name}». No se puede si tiene productos o subcategorías activas.`,
      confirmLabel: next ? 'Activar' : 'Desactivar',
      cancelLabel: 'Cancelar',
      danger: !next,
    });
    confirm$.subscribe((ok) => {
      if (!ok) return;
      this.repo.setCategoryActive(this.auth.businessId(), row.id, next).subscribe({
        next: () => {
          this.toast.success(next ? 'Categoría activada' : 'Categoría desactivada');
          this.reload();
        },
        error: (err: Error) => this.toast.error(err.message || 'No se pudo cambiar el estado.'),
      });
    });
  }
}
