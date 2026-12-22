/**
 * Ficha de una venta. El borrador se ajusta; la confirmada solo admite
 * pagos o una cancelación. No se reescribe el precio histórico.
 * El H1 es shared element con el número del listado (KMDS-006).
 */
import { Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { AuthService } from '../../core/auth/auth.service';
import { APP_ROUTES } from '../../core/navigation/routes';
import { PermissionService } from '../../core/permissions/permission.service';
import { FleetPermission } from '../../core/permissions/permissions';
import {
  INVENTORY_REPOSITORY,
  SALE_REPOSITORY,
} from '../../data-access/tokens/repositories.tokens';
import { Product, SalePaymentMethod, SaleView } from '../../data-access/models';
import { millisToDecimal } from '../../data-access/sales/sale-money';
import { formatMoney } from '../../shared/format/catalog-price';
import { FleetBadgeComponent } from '../../shared/badge/fleet-badge';
import { FleetErrorStateComponent } from '../../shared/error-state/fleet-error-state';
import {
  entityTransitionName,
  injectEntityPreview,
} from '../../shared/motion/fleet-entity-preview';
import { FleetPageHeaderComponent } from '../../shared/page-header/fleet-page-header';
import { saleDetailTitle } from './utils/sale-preview';
import { FleetSkeletonComponent } from '../../shared/skeleton/fleet-skeleton';
import { paymentStatusLabel, saleStatusLabel } from './sales.page';
import { saleActorFromUser } from './utils/sale-actor';

@Component({
  selector: 'app-sale-detail-page',
  imports: [
    FormsModule,
    RouterLink,
    MatButtonModule,
    FleetPageHeaderComponent,
    FleetSkeletonComponent,
    FleetErrorStateComponent,
    FleetBadgeComponent,
  ],
  templateUrl: './sale-detail.page.html',
  styleUrl: './sale-detail.page.scss',
})
export class SaleDetailPage implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly auth = inject(AuthService);
  private readonly sales = inject(SALE_REPOSITORY);
  private readonly inventory = inject(INVENTORY_REPOSITORY);
  private readonly permissions = inject(PermissionService);

  readonly listPath = APP_ROUTES.sales;
  /** Encabezado provisional enviado por el listado; solo mientras carga (KMDS-006). */
  readonly preview = signal(injectEntityPreview('sale', this.route.snapshot.paramMap.get('id')));
  readonly transitionName = (id: string) => entityTransitionName('sale', id);
  readonly detailTitle = saleDetailTitle;
  readonly loading = signal(true);
  readonly loadError = signal<string | null>(null);
  readonly workError = signal<string | null>(null);
  readonly view = signal<SaleView | null>(null);
  readonly products = signal<Product[]>([]);
  readonly canDraft = this.permissions.can(FleetPermission.SalesDraftWrite);
  readonly canConfirm = this.permissions.can(FleetPermission.SalesConfirm);
  readonly canPrice = this.permissions.can(FleetPermission.SalesPriceOverride);
  readonly canDiscount = this.permissions.can(FleetPermission.SalesDiscount);
  readonly canPay = this.permissions.can(FleetPermission.SalesPayment);
  readonly canCancel = this.permissions.can(FleetPermission.SalesCancel);
  readonly money = formatMoney;
  readonly when = (value: string): string => new Date(value).toLocaleString('es-CO');
  readonly quantity = millisToDecimal;
  readonly statusLabel = saleStatusLabel;
  readonly paymentLabel = paymentStatusLabel;
  extraProductId = '';
  extraQty = '1';
  paymentAmount: number | null = null;
  paymentMethod: SalePaymentMethod = 'CASH';
  returnToStock = false;
  cancelNote = '';

  ngOnInit(): void {
    this.inventory.listProducts(this.auth.businessId(), { pageSize: 200 }).subscribe({
      next: (page) => this.products.set(page.items.filter((item) => item.status === 'ACTIVE')),
      error: () => this.products.set([]),
    });
    this.reload();
  }

  reload(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (!id) {
      this.loadError.set('No se indicó la venta.');
      this.loading.set(false);
      return;
    }
    this.loading.set(true);
    this.sales.getById(this.auth.businessId(), id, this.actor()).subscribe({
      next: (view) => {
        this.view.set(view);
        this.loading.set(false);
      },
      error: (error: Error) => {
        this.loadError.set(error.message);
        this.loading.set(false);
      },
    });
  }

  saveQuantity(lineId: string, quantity: string): void {
    this.patch(lineId, { quantity });
  }

  savePrice(lineId: string, raw: string): void {
    const unitPriceMinor = Number(raw);
    this.patch(lineId, { unitPriceMinor });
  }

  saveDiscount(lineId: string, raw: string): void {
    this.patch(lineId, { discountMinor: Number(raw) });
  }

  remove(lineId: string): void {
    const current = this.view();
    if (!current) return;
    this.sales.removeLine(this.auth.businessId(), current.sale.id, lineId, this.actor()).subscribe({
      next: (sale) => this.view.set({ ...current, sale }),
      error: (error: Error) => this.workError.set(error.message),
    });
  }

  addProduct(): void {
    const current = this.view();
    if (!current) return;
    this.sales
      .addLine(
        this.auth.businessId(),
        current.sale.id,
        { productId: this.extraProductId, quantity: this.extraQty },
        this.actor(),
      )
      .subscribe({
        next: (sale) => {
          this.view.set({ ...current, sale });
          this.workError.set(null);
        },
        error: (error: Error) => this.workError.set(error.message),
      });
  }

  confirm(): void {
    const current = this.view();
    if (!current) return;
    this.sales.confirm(this.auth.businessId(), current.sale.id, this.actor()).subscribe({
      next: () => this.reload(),
      error: (error: Error) => this.workError.set(error.message),
    });
  }

  pay(): void {
    const current = this.view();
    if (!current || this.paymentAmount == null) return;
    this.sales
      .registerPayment(
        this.auth.businessId(),
        current.sale.id,
        { amountMinor: this.paymentAmount, method: this.paymentMethod },
        this.actor(),
      )
      .subscribe({
        next: () => {
          this.paymentAmount = null;
          this.reload();
        },
        error: (error: Error) => this.workError.set(error.message),
      });
  }

  methodLabel(method: SalePaymentMethod): string {
    if (method === 'CASH') return 'Efectivo';
    if (method === 'TRANSFER') return 'Transferencia';
    return 'Otro';
  }

  movementLabel(type: string): string {
    if (type === 'EXIT') return 'Salida';
    if (type === 'RETURN') return 'Devolución';
    if (type === 'ENTRY') return 'Entrada';
    return type;
  }

  activityLabel(action: string): string {
    const labels: Record<string, string> = {
      SALE_DRAFT_CREATED: 'Borrador creado',
      SALE_LINE_CHANGED: 'Línea modificada',
      SALE_CONFIRMED: 'Venta confirmada',
      SALE_PAYMENT_RECORDED: 'Pago registrado',
      SALE_CANCELLED: 'Venta cancelada',
      PRICE_OVERRIDDEN: 'Precio modificado',
    };
    return labels[action] || action;
  }

  productOf(productId: string): string {
    return (
      this.view()?.sale.lines.find((line) => line.productId === productId)?.productName ||
      this.products().find((product) => product.id === productId)?.name ||
      productId
    );
  }

  cancel(): void {
    const current = this.view();
    if (!current) return;
    this.sales
      .cancel(
        this.auth.businessId(),
        current.sale.id,
        { returnToStock: this.returnToStock, note: this.cancelNote },
        this.actor(),
      )
      .subscribe({
        next: () => this.reload(),
        error: (error: Error) => this.workError.set(error.message),
      });
  }

  private patch(
    lineId: string,
    patch: { quantity?: string; unitPriceMinor?: number; discountMinor?: number },
  ): void {
    const current = this.view();
    if (!current) return;
    this.sales
      .updateLine(this.auth.businessId(), current.sale.id, lineId, patch, this.actor())
      .subscribe({
        next: (sale) => {
          this.view.set({ ...current, sale });
          this.workError.set(null);
        },
        error: (error: Error) => this.workError.set(error.message),
      });
  }

  private actor() {
    return saleActorFromUser(this.auth.requireUser());
  }
}
