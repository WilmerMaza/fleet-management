/**
 * Inventario — módulo con vistas Productos y Movimientos (pestañas).
 *
 * Un solo encabezado. Alta en `/app/inventory/new`; edición en `…/:id/edit`.
 * Precio = `price` (API `salePrice`). Sin ingreso rápido en este lote.
 * El nombre del producto es shared element con el H1 de la ficha (KMDS-006).
 *
 * Relacionados: product-form.page.ts, utils/inventory-stock.ts, doc 11.
 */
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { AuthService } from '../../core/auth/auth.service';
import {
  APP_ROUTES,
  inventoryAdjustPath,
  inventoryEntryPath,
  inventoryExitPath,
  productDetailPath,
  productEditPath,
} from '../../core/navigation/routes';
import { PermissionService } from '../../core/permissions/permission.service';
import { FleetPermission } from '../../core/permissions/permissions';
import {
  InventoryMovement,
  Product,
  ProductBrand,
  ProductCategory,
} from '../../data-access/models';
import {
  INVENTORY_REPOSITORY,
  PRODUCT_CATALOG_REPOSITORY,
} from '../../data-access/tokens/repositories.tokens';
import { tablistKeyTarget } from '../../shared/a11y/tablist-keyboard';
import { FleetEmptyStateComponent } from '../../shared/empty-state/fleet-empty-state';
import { FleetErrorStateComponent } from '../../shared/error-state/fleet-error-state';
import {
  FleetFilterControl,
  FleetFilterValues,
  hasActiveFilters,
} from '../../shared/filters/fleet-filters.models';
import { FleetFiltersComponent } from '../../shared/filters/fleet-filters';
import { entityPreviewState, entityTransitionName } from '../../shared/motion/fleet-entity-preview';
import { FleetPageHeaderComponent } from '../../shared/page-header/fleet-page-header';
import { FleetSkeletonComponent } from '../../shared/skeleton/fleet-skeleton';
import {
  INVENTORY_MOVEMENT_LABEL,
  inventoryMovementTone,
} from '../../shared/status/fleet-status-labels';
import { FleetTableAction, FleetTableColumn } from '../../shared/table/fleet-table.models';
import { FleetTableComponent } from '../../shared/table/fleet-table';
import {
  INVENTORY_EMPTY,
  INVENTORY_LIST_LOAD_ERROR,
  INVENTORY_MOVEMENT_TYPE_FILTER_OPTIONS,
  INVENTORY_MOVEMENTS_LOAD_ERROR,
  INVENTORY_PAGE_DESCRIPTION,
  INVENTORY_PAGE_HELP,
  INVENTORY_STOCK_FILTER_OPTIONS,
  INVENTORY_VIEWS,
  InventoryModuleView,
} from './constants/inventory-list.constants';
import { INVENTORY_OPS } from './constants/inventory-ops.constants';
import { InventoryOpsPanelComponent } from './components/inventory-ops-panel/inventory-ops-panel';
import {
  countProductsByStockLevel,
  formatProductSalePrice,
  productStockLevel,
  productStockLevelLabel,
  productStockLevelTone,
} from './utils/inventory-stock';
import { FleetPageHelpComponent } from '../../shared/page-help/fleet-page-help';

/** `state` de navegación hacia la ficha: el H1 continúa el nombre (KMDS-006). */
function productPreviewState(product: Pick<Product, 'id' | 'name'>): Record<string, unknown> {
  return entityPreviewState('product', product.id, product.name);
}

@Component({
  selector: 'app-inventory-page',
  imports: [
    RouterLink,
    MatButtonModule,
    MatIconModule,
    MatProgressBarModule,
    FleetPageHeaderComponent,
    FleetPageHelpComponent,
    FleetFiltersComponent,
    FleetTableComponent,
    FleetSkeletonComponent,
    FleetEmptyStateComponent,
    FleetErrorStateComponent,
    InventoryOpsPanelComponent,
  ],
  templateUrl: './inventory.page.html',
  styleUrl: './inventory.page.scss',
})
export class InventoryPage implements OnInit {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly repo = inject(INVENTORY_REPOSITORY);
  private readonly catalog = inject(PRODUCT_CATALOG_REPOSITORY);
  private readonly permissions = inject(PermissionService);

  readonly newProductPath = APP_ROUTES.inventoryNew;
  readonly settingsPath = APP_ROUTES.inventorySettings;
  readonly entryPath = APP_ROUTES.inventoryEntry;
  readonly exitPath = APP_ROUTES.inventoryExit;
  readonly adjustPath = APP_ROUTES.inventoryAdjust;
  readonly purchasePath = APP_ROUTES.inventoryPurchaseReceipt;
  readonly pageDescription = INVENTORY_PAGE_DESCRIPTION;
  readonly pageHelp = INVENTORY_PAGE_HELP;
  readonly opsCatalogHint = INVENTORY_OPS.catalogHint;
  readonly emptyCopy = INVENTORY_EMPTY;
  readonly views = INVENTORY_VIEWS;
  readonly productRowLabel = (p: Product) => `${p.sku} · ${p.name}`;

  readonly view = signal<InventoryModuleView>('products');
  readonly products = signal<Product[]>([]);
  readonly movements = signal<InventoryMovement[]>([]);
  readonly loading = signal(true);
  readonly loaded = signal(false);
  readonly loadError = signal<string | null>(null);
  readonly movementsError = signal<string | null>(null);
  readonly productFilters = signal<FleetFilterValues>({
    search: '',
    stock: '',
    categoryId: '',
    subcategoryId: '',
    brandId: '',
  });
  readonly movementFilters = signal<FleetFilterValues>({
    search: '',
    type: '',
    productId: '',
  });
  readonly categories = signal<ProductCategory[]>([]);
  readonly brands = signal<ProductBrand[]>([]);

  readonly canWrite = computed(() => this.permissions.can(FleetPermission.InventoryWrite));
  readonly canAdjust = computed(() => this.permissions.can(FleetPermission.InventoryAdjust));
  readonly canConfigureCatalog = computed(
    () =>
      this.permissions.can(FleetPermission.InventoryCategoriesRead) ||
      this.permissions.can(FleetPermission.InventoryBrandsRead),
  );
  readonly productFiltersActive = computed(() => hasActiveFilters(this.productFilters()));
  readonly movementFiltersActive = computed(() => hasActiveFilters(this.movementFilters()));
  readonly reloading = computed(() => this.loading() && this.loaded());

  readonly stockStats = computed(() => countProductsByStockLevel(this.products()));

  readonly subcategoryFilterOptions = computed(() => {
    const rootId = this.productFilters()['categoryId'];
    if (!rootId) return [];
    const root = this.categories().find((c) => c.id === rootId);
    return (root?.children ?? []).map((c) => ({ value: c.id, label: c.name }));
  });

  readonly filteredProducts = computed(() => {
    const f = this.productFilters();
    let items = this.products();
    const q = (f['search'] || '').trim().toLowerCase();
    if (q) {
      items = items.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q) ||
          (p.category?.name ?? '').toLowerCase().includes(q) ||
          (p.brand?.name ?? '').toLowerCase().includes(q),
      );
    }
    const stock = f['stock'];
    if (stock === 'available' || stock === 'low' || stock === 'out') {
      items = items.filter((p) => productStockLevel(p) === stock);
    }
    const subcategoryId = f['subcategoryId'];
    const categoryId = f['categoryId'];
    if (subcategoryId) {
      items = items.filter((p) => p.categoryId === subcategoryId);
    } else if (categoryId) {
      items = items.filter(
        (p) =>
          p.categoryId === categoryId ||
          p.rootCategoryId === categoryId ||
          p.category?.parentId === categoryId,
      );
    }
    const brandId = f['brandId'];
    if (brandId) {
      items = items.filter((p) => p.brandId === brandId);
    }
    return items;
  });

  readonly filteredMovements = computed(() => {
    const f = this.movementFilters();
    const byId = new Map(this.products().map((p) => [p.id, p]));
    let items = this.movements();
    const type = f['type'];
    if (type) {
      items = items.filter((m) => m.type === type);
    }
    const productId = f['productId'];
    if (productId) {
      items = items.filter((m) => m.productId === productId);
    }
    const q = (f['search'] || '').trim().toLowerCase();
    if (q) {
      items = items.filter((m) => {
        const product = byId.get(m.productId);
        const hay = [
          product?.sku,
          product?.name,
          m.reason,
          m.relatedEntityType,
          m.relatedEntityId,
          INVENTORY_MOVEMENT_LABEL[m.type],
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        return hay.includes(q);
      });
    }
    return items;
  });

  readonly productsEmpty = computed(
    () => this.loaded() && !this.loadError() && this.filteredProducts().length === 0,
  );
  readonly movementsEmpty = computed(
    () =>
      this.loaded() &&
      !this.movementsError() &&
      !this.loadError() &&
      this.filteredMovements().length === 0,
  );

  readonly productResultSummary = computed(() => {
    if (!this.loaded() || this.loadError()) {
      return null;
    }
    const total = this.filteredProducts().length;
    return `${total.toLocaleString('es-CO')} ${total === 1 ? 'producto' : 'productos'}`;
  });

  readonly movementResultSummary = computed(() => {
    if (!this.loaded() || this.movementsError()) {
      return null;
    }
    const total = this.filteredMovements().length;
    return `${total.toLocaleString('es-CO')} ${total === 1 ? 'movimiento' : 'movimientos'}`;
  });

  readonly productFilterControls = computed<FleetFilterControl[]>(() => [
    {
      key: 'search',
      label: 'Buscar',
      type: 'text',
      placeholder: 'SKU, nombre, categoría…',
    },
    {
      key: 'stock',
      label: 'Estado',
      type: 'select',
      options: [...INVENTORY_STOCK_FILTER_OPTIONS],
    },
    {
      key: 'categoryId',
      label: 'Categoría',
      type: 'select',
      options: this.categories().map((c) => ({ value: c.id, label: c.name })),
    },
    {
      key: 'subcategoryId',
      label: 'Subcategoría',
      type: 'select',
      options: this.subcategoryFilterOptions(),
    },
    {
      key: 'brandId',
      label: 'Marca',
      type: 'select',
      options: this.brands().map((b) => ({ value: b.id, label: b.name })),
    },
  ]);

  readonly movementFilterControls = computed<FleetFilterControl[]>(() => [
    {
      key: 'search',
      label: 'Buscar',
      type: 'text',
      placeholder: 'Producto, motivo, referencia…',
    },
    {
      key: 'type',
      label: 'Tipo',
      type: 'select',
      options: [...INVENTORY_MOVEMENT_TYPE_FILTER_OPTIONS],
    },
    {
      key: 'productId',
      label: 'Producto',
      type: 'select',
      options: this.products().map((p) => ({
        value: p.id,
        label: `${p.sku} · ${p.name}`,
      })),
    },
  ]);

  readonly productColumns: FleetTableColumn<Product>[] = [
    {
      key: 'sku',
      header: 'SKU',
      value: (p) => p.sku,
      className: 'col-sku',
      link: (p) => productDetailPath(p.id),
      linkState: (p) => productPreviewState(p),
      sticky: 'start',
      minWidth: '7rem',
    },
    {
      key: 'name',
      card: 'title',
      header: 'Producto',
      value: (p) => p.name,
      link: (p) => productDetailPath(p.id),
      linkState: (p) => productPreviewState(p),
      viewTransitionName: (p) => entityTransitionName('product', p.id),
      minWidth: '12rem',
    },
    {
      key: 'classification',
      header: 'Clasificación',
      value: (p) => formatProductClassification(p),
      minWidth: '10rem',
    },
    {
      key: 'unit',
      header: 'Unidad',
      value: (p) => p.unit,
    },
    {
      key: 'stock',
      card: 'meta',
      header: 'Existencia',
      type: 'number',
      value: (p) => p.stock.toLocaleString('es-CO'),
      minWidth: '6rem',
    },
    {
      key: 'minStock',
      header: 'Mínimo',
      type: 'number',
      value: (p) => p.minStock.toLocaleString('es-CO'),
    },
    {
      key: 'price',
      card: 'meta',
      header: 'Precio de venta',
      value: (p) => formatProductSalePrice(p.price),
      className: 'col-price',
      minWidth: '8rem',
    },
    {
      key: 'stockStatus',
      card: 'badge',
      header: 'Estado',
      type: 'badge',
      value: (p) => productStockLevelLabel(productStockLevel(p)),
      cellClass: (p) => `tone-${productStockLevelTone(productStockLevel(p))}`,
    },
  ];

  readonly productActions: FleetTableAction<Product>[] = [
    {
      id: 'view',
      label: 'Consultar',
      icon: 'visibility',
    },
    {
      id: 'entry',
      label: 'Entrada',
      icon: 'login',
      visible: () => this.canWrite(),
    },
    {
      id: 'exit',
      label: 'Salida',
      icon: 'logout',
      visible: () => this.canWrite(),
    },
    {
      id: 'adjust',
      label: 'Ajuste',
      icon: 'tune',
      visible: () => this.canAdjust(),
    },
    {
      id: 'edit',
      label: 'Editar',
      icon: 'edit',
      visible: () => this.canWrite(),
    },
  ];

  readonly movementColumns: FleetTableColumn<InventoryMovement>[] = [
    {
      key: 'createdAt',
      header: 'Fecha',
      value: (m) => formatMovementWhen(m.createdAt),
      minWidth: '9rem',
    },
    {
      key: 'type',
      card: 'badge',
      header: 'Tipo',
      type: 'badge',
      value: (m) => INVENTORY_MOVEMENT_LABEL[m.type] ?? m.type,
      cellClass: (m) => `tone-${inventoryMovementTone(m.type)}`,
    },
    {
      key: 'product',
      card: 'title',
      header: 'Producto',
      value: (m) => this.productLabel(m.productId),
      minWidth: '11rem',
    },
    {
      key: 'quantity',
      card: 'meta',
      header: 'Cantidad',
      type: 'number',
      value: (m) => m.quantity.toLocaleString('es-CO'),
    },
    {
      key: 'unit',
      header: 'Unidad',
      value: (m) => this.productUnit(m.productId),
    },
    {
      key: 'balance',
      card: 'meta',
      header: 'Saldo',
      type: 'number',
      value: (m) => m.balanceAfter.toLocaleString('es-CO'),
    },
    {
      key: 'reason',
      header: 'Motivo',
      value: (m) => m.reason?.trim() || '—',
      minWidth: '10rem',
    },
    {
      key: 'reference',
      header: 'Referencia',
      value: (m) => this.movementReference(m),
    },
    {
      key: 'user',
      header: 'Usuario',
      value: (m) => m.createdBy?.trim() || '—',
    },
  ];

  constructor() {
    this.route.queryParamMap.pipe(takeUntilDestroyed()).subscribe((params) => {
      const tab = params.get('tab');
      if (tab === 'movements' || tab === 'products') {
        this.view.set(tab);
      }
    });
  }

  ngOnInit(): void {
    this.loadCatalogFilters();
    this.reload();
  }

  setView(next: InventoryModuleView): void {
    if (this.view() === next) {
      return;
    }
    this.view.set(next);
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: next === 'products' ? {} : { tab: next },
      queryParamsHandling: '',
      replaceUrl: true,
    });
  }

  /** Activación automática: ambas vistas usan datos ya cargados. */
  onViewTabKeydown(event: KeyboardEvent, index: number): void {
    const target = tablistKeyTarget(event.key, index, this.views.length);
    if (target === null) {
      return;
    }
    event.preventDefault();
    const next = this.views[target].id;
    this.setView(next);
    queueMicrotask(() => document.getElementById(`inventory-tab-${next}`)?.focus());
  }

  onProductFiltersChange(values: FleetFilterValues): void {
    const prev = this.productFilters();
    const next = { ...values };
    if (next['categoryId'] !== prev['categoryId']) {
      next['subcategoryId'] = '';
    }
    this.productFilters.set(next);
  }

  onMovementFiltersChange(values: FleetFilterValues): void {
    this.movementFilters.set(values);
  }

  goNewProduct(): void {
    void this.router.navigateByUrl(this.newProductPath);
  }

  reload(): void {
    this.loading.set(true);
    this.loadError.set(null);
    this.movementsError.set(null);
    const businessId = this.auth.businessId();
    const f = this.productFilters();
    const categoryId = f['subcategoryId'] || f['categoryId'] || undefined;
    const brandId = f['brandId'] || undefined;
    this.repo
      .listProducts(businessId, {
        ...(categoryId ? { categoryId } : {}),
        ...(brandId ? { brandId } : {}),
      })
      .subscribe({
        next: (r) => {
          this.products.set(r.items);
          this.loaded.set(true);
          this.loading.set(false);
        },
        error: (err: Error) => {
          this.loadError.set(err.message || INVENTORY_LIST_LOAD_ERROR);
          this.loading.set(false);
        },
      });
    this.repo.listMovements(businessId).subscribe({
      next: (m) => this.movements.set(m),
      error: (err: Error) => {
        this.movementsError.set(err.message || INVENTORY_MOVEMENTS_LOAD_ERROR);
      },
    });
  }

  private loadCatalogFilters(): void {
    const businessId = this.auth.businessId();
    this.catalog.listCategories(businessId, { tree: true, activeOnly: true }).subscribe({
      next: (rows) => this.categories.set(rows.filter((c) => !c.parentId)),
    });
    this.catalog.listBrands(businessId, { activeOnly: true }).subscribe({
      next: (rows) => this.brands.set(rows),
    });
  }

  onProductAction(actionId: string, product: Product): void {
    if (actionId === 'view') {
      void this.router.navigateByUrl(productDetailPath(product.id), {
        state: productPreviewState(product),
      });
      return;
    }
    if (actionId === 'entry') {
      void this.router.navigateByUrl(inventoryEntryPath(product.id));
      return;
    }
    if (actionId === 'exit') {
      void this.router.navigateByUrl(inventoryExitPath(product.id));
      return;
    }
    if (actionId === 'adjust') {
      void this.router.navigateByUrl(inventoryAdjustPath(product.id));
      return;
    }
    if (actionId === 'edit') {
      void this.router.navigateByUrl(productEditPath(product.id));
    }
  }

  applyStockFilter(stock: '' | 'low' | 'out'): void {
    this.setView('products');
    this.productFilters.set({
      ...this.productFilters(),
      stock,
    });
  }

  productLabel(id: string): string {
    const p = this.products().find((item) => item.id === id);
    return p ? `${p.sku} · ${p.name}` : id;
  }

  productUnit(id: string): string {
    return this.products().find((item) => item.id === id)?.unit ?? '—';
  }

  movementReference(m: InventoryMovement): string {
    if (!m.relatedEntityType && !m.relatedEntityId) {
      return '—';
    }
    const type = m.relatedEntityType ?? 'ref';
    const id = m.relatedEntityId ? ` ${m.relatedEntityId.slice(0, 8)}` : '';
    return `${type}${id}`;
  }
}

function formatProductClassification(p: Product): string {
  if (p.category?.parentId) {
    const root = p.rootCategoryName ? `${p.rootCategoryName} · ` : '';
    return `${root}${p.category.name}`;
  }
  if (p.category?.name) return p.category.name;
  if (p.rootCategoryName) return p.rootCategoryName;
  return '—';
}

function formatMovementWhen(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return iso || '—';
  }
  return new Intl.DateTimeFormat('es-CO', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(date);
}
