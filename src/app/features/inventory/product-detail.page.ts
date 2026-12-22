/**
 * Consulta de producto (`/app/inventory/:id`). Solo lectura.
 *
 * Cabecera + franja de existencias a ancho de cabina; datos de catálogo en
 * rejilla. La edición vive en `product-form.page`; el stock no se altera aquí.
 * El H1 es shared element con el nombre del listado (KMDS-006).
 */
import { Component, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { Title } from '@angular/platform-browser';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { BreadcrumbService } from '../../core/navigation/breadcrumb.service';
import { APP_ROUTES, productEditPath } from '../../core/navigation/routes';
import { PermissionService } from '../../core/permissions/permission.service';
import { FleetPermission } from '../../core/permissions/permissions';
import { Product } from '../../data-access/models';
import { INVENTORY_REPOSITORY } from '../../data-access/tokens/repositories.tokens';
import { FleetErrorStateComponent } from '../../shared/error-state/fleet-error-state';
import {
  entityTransitionName,
  injectEntityPreview,
} from '../../shared/motion/fleet-entity-preview';
import { FleetPageHeaderComponent } from '../../shared/page-header/fleet-page-header';
import { FleetSkeletonComponent } from '../../shared/skeleton/fleet-skeleton';
import { FleetBadgeComponent } from '../../shared/badge/fleet-badge';
import {
  formatProductSalePrice,
  productStockLevel,
  productStockLevelLabel,
  productStockLevelTone,
} from './utils/inventory-stock';

@Component({
  selector: 'app-product-detail-page',
  imports: [
    RouterLink,
    MatButtonModule,
    MatIconModule,
    FleetPageHeaderComponent,
    FleetSkeletonComponent,
    FleetErrorStateComponent,
    FleetBadgeComponent,
  ],
  templateUrl: './product-detail.page.html',
  styleUrl: './product-detail.page.scss',
})
export class ProductDetailPage implements OnInit {
  private readonly auth = inject(AuthService);
  private readonly repo = inject(INVENTORY_REPOSITORY);
  private readonly route = inject(ActivatedRoute);
  private readonly permissions = inject(PermissionService);
  private readonly breadcrumbs = inject(BreadcrumbService);
  private readonly documentTitle = inject(Title);
  private readonly destroyRef = inject(DestroyRef);

  private readonly productId = this.route.snapshot.paramMap.get('id');

  readonly inventoryPath = APP_ROUTES.inventory;
  /** Rutas base sin query — `routerLink` no parsea `?` embebido (INV-L1). */
  readonly entryPath = APP_ROUTES.inventoryEntry;
  readonly exitPath = APP_ROUTES.inventoryExit;
  readonly adjustPath = APP_ROUTES.inventoryAdjust;
  readonly canWrite = this.permissions.can(FleetPermission.InventoryWrite);
  readonly canAdjust = this.permissions.can(FleetPermission.InventoryAdjust);
  /** Encabezado provisional enviado por el listado; solo mientras carga (KMDS-006). */
  readonly preview = signal(injectEntityPreview('product', this.productId));
  readonly transitionName = (id: string) => entityTransitionName('product', id);
  readonly product = signal<Product | null>(null);
  readonly loading = signal(true);
  readonly loadError = signal<string | null>(null);

  readonly formatPrice = formatProductSalePrice;
  readonly stockLabel = productStockLevelLabel;
  readonly stockTone = productStockLevelTone;
  readonly stockLevel = productStockLevel;

  ngOnInit(): void {
    if (this.productId) {
      this.load(this.productId);
    } else {
      this.loading.set(false);
      this.loadError.set('Producto no encontrado');
    }
  }

  editPath(): string | null {
    return this.productId ? productEditPath(this.productId) : null;
  }

  /** Query para precargar producto en ops de stock (`routerLink` + `queryParams`). */
  stockQueryParams(): { productId: string } | null {
    return this.productId ? { productId: this.productId } : null;
  }

  retry(): void {
    if (this.productId) {
      this.load(this.productId);
    }
  }

  rootCategoryLabel(p: Product): string {
    if (p.rootCategoryName) return p.rootCategoryName;
    if (p.category && !p.category.parentId) return p.category.name;
    return '—';
  }

  subcategoryLabel(p: Product): string {
    if (p.category?.parentId) return p.category.name;
    return '—';
  }

  private load(id: string): void {
    this.loading.set(true);
    this.loadError.set(null);
    this.repo
      .getProduct(this.auth.businessId(), id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (product) => {
          this.product.set(product);
          this.loading.set(false);
          this.breadcrumbs.setCurrentLabel(product.name);
          this.documentTitle.setTitle(`${product.name} · Inventario · KONTI`);
        },
        error: () => {
          this.loading.set(false);
          this.loadError.set('No se pudo cargar el producto.');
          this.breadcrumbs.setCurrentLabel('Producto');
        },
      });
  }
}
