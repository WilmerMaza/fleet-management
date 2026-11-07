/**
 * Inventario — productos y movimientos con shared UI.
 *
 * El alta de producto y el ingreso rápido siguen en tarjetas de la página.
 * El descarte del alta pregunta solo si hay cambios. La recarga con productos
 * ya visibles no vuelve al skeleton. El filtro es en cliente y no recarga.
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
import { INVENTORY_REPOSITORY } from '../../data-access/tokens/repositories.tokens';
import { InventoryMovement, Product } from '../../data-access/models';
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
import {
  INVENTORY_MOVEMENT_LABEL,
  inventoryMovementTone,
} from '../../shared/status/fleet-status-labels';

@Component({
  selector: 'app-inventory-page',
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
  templateUrl: './inventory.page.html',
  styleUrl: './inventory.page.scss',
})
export class InventoryPage implements OnInit {
  private readonly auth = inject(AuthService);
  private readonly repo = inject(INVENTORY_REPOSITORY);
  private readonly fb = inject(FormBuilder);
  private readonly permissions = inject(PermissionService);
  private readonly dialogs = inject(FleetDialogService);
  private readonly destroyRef = inject(DestroyRef);
  private openedForm: ReturnType<InventoryPage['form']['getRawValue']> | null = null;
  private discardOpen = false;

  readonly products = signal<Product[]>([]);
  readonly movements = signal<InventoryMovement[]>([]);
  readonly loading = signal(true);
  readonly loaded = signal(false);
  readonly loadError = signal<string | null>(null);
  readonly showForm = signal(false);
  readonly formError = signal<string | null>(null);
  readonly filterValues = signal<FleetFilterValues>({ search: '', stock: '' });

  readonly canWrite = computed(() => this.permissions.can(FleetPermission.InventoryWrite));
  readonly filtersActive = computed(() => hasActiveFilters(this.filterValues()));
  readonly isEmpty = computed(
    () => this.loaded() && !this.loadError() && this.filteredProducts().length === 0,
  );
  readonly reloading = computed(() => this.loading() && this.loaded());
  readonly resultSummary = computed(() => {
    if (!this.loaded() || this.loadError()) {
      return null;
    }
    const total = this.filteredProducts().length;
    return `${total.toLocaleString('es-CO')} ${total === 1 ? 'producto' : 'productos'}`;
  });

  readonly filteredProducts = computed(() => {
    const f = this.filterValues();
    let items = this.products();
    const q = (f['search'] || '').toLowerCase();
    if (q) {
      items = items.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q) ||
          (p.category ?? '').toLowerCase().includes(q),
      );
    }
    if (f['stock'] === 'low') {
      items = items.filter((p) => p.stock <= p.minStock);
    } else if (f['stock'] === 'ok') {
      items = items.filter((p) => p.stock > p.minStock);
    }
    return items;
  });

  readonly filterControls: FleetFilterControl[] = [
    {
      key: 'search',
      label: 'Buscar',
      type: 'text',
      placeholder: 'SKU, nombre, categoría…',
    },
    {
      key: 'stock',
      label: 'Existencias',
      type: 'select',
      options: [
        { value: 'ok', label: 'Sobre mínimo' },
        { value: 'low', label: 'En o bajo mínimo' },
      ],
    },
  ];

  readonly productColumns: FleetTableColumn<Product>[] = [
    { key: 'sku', header: 'SKU', value: (p) => p.sku, className: 'col-name' },
    { key: 'name', header: 'Nombre', value: (p) => p.name },
    {
      key: 'stock',
      header: 'Stock',
      type: 'badge',
      value: (p) => `${p.stock.toLocaleString('es-CO')} ${p.unit}`,
      cellClass: (p) => (p.stock <= p.minStock ? 'tone-danger' : 'tone-ok'),
    },
    {
      key: 'minStock',
      header: 'Mín.',
      type: 'number',
      value: (p) => p.minStock.toLocaleString('es-CO'),
    },
  ];

  readonly movementColumns: FleetTableColumn<InventoryMovement>[] = [
    {
      key: 'type',
      header: 'Tipo',
      type: 'badge',
      value: (m) => INVENTORY_MOVEMENT_LABEL[m.type] ?? m.type,
      cellClass: (m) => `tone-${inventoryMovementTone(m.type)}`,
    },
    {
      key: 'product',
      header: 'Producto',
      value: (m) => this.productName(m.productId),
    },
    {
      key: 'quantity',
      header: 'Cant.',
      type: 'number',
      value: (m) => m.quantity.toLocaleString('es-CO'),
    },
    {
      key: 'balance',
      header: 'Saldo',
      type: 'number',
      value: (m) => m.balanceAfter.toLocaleString('es-CO'),
    },
    {
      key: 'reason',
      header: 'Motivo',
      value: (m) => m.reason || '—',
    },
  ];

  readonly form = this.fb.nonNullable.group({
    sku: ['', Validators.required],
    name: ['', Validators.required],
    category: [''],
    unit: ['UND', Validators.required],
    stock: [0, Validators.required],
    minStock: [0, Validators.required],
    status: ['ACTIVE' as const],
  });

  readonly entryForm = this.fb.nonNullable.group({
    productId: ['', Validators.required],
    quantity: [1, Validators.required],
    reason: ['Compra / ingreso'],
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
    const businessId = this.auth.businessId();
    this.repo.listProducts(businessId).subscribe({
      next: (r) => {
        this.products.set(r.items);
        this.loaded.set(true);
        this.loading.set(false);
      },
      error: (err: Error) => {
        this.loadError.set(err.message || 'No se pudo cargar el inventario.');
        this.loading.set(false);
      },
    });
    this.repo.listMovements(businessId).subscribe((m) => this.movements.set(m));
  }

  saveProduct(): void {
    this.formError.set(null);
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.formError.set('SKU, nombre y unidad son obligatorios.');
      return;
    }
    const v = this.form.getRawValue();
    this.repo
      .createProduct(this.auth.businessId(), {
        sku: v.sku,
        name: v.name,
        category: v.category || undefined,
        unit: v.unit,
        stock: Number(v.stock),
        minStock: Number(v.minStock),
        status: v.status,
      })
      .subscribe({
        next: () => {
          this.hideCreate();
          this.reload();
        },
        error: (err: Error) => this.formError.set(err.message || 'No se pudo crear el producto'),
      });
  }

  registerEntry(): void {
    if (this.entryForm.invalid) {
      this.entryForm.markAllAsTouched();
      return;
    }
    const v = this.entryForm.getRawValue();
    this.repo
      .registerMovement(this.auth.businessId(), {
        productId: v.productId,
        type: 'ENTRY',
        quantity: Number(v.quantity),
        reason: v.reason,
        createdBy: this.auth.user()?.id,
      })
      .subscribe({
        next: () => this.reload(),
        error: (err: Error) =>
          this.loadError.set(err.message || 'No se pudo registrar la entrada.'),
      });
  }

  productName(id: string): string {
    return this.products().find((p) => p.id === id)?.name || id;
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
