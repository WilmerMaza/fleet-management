/**
 * Alta de una venta directa, en página y no en un modal.
 *
 * El borrador se arma aquí y se persiste de una vez. Confirmar es otra
 * operación del repositorio: esta pantalla no escribe inventario.
 */
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { firstValueFrom } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import { APP_ROUTES, saleDetailPath } from '../../core/navigation/routes';
import { PermissionService } from '../../core/permissions/permission.service';
import { FleetPermission } from '../../core/permissions/permissions';
import {
  CUSTOMER_REPOSITORY,
  INVENTORY_REPOSITORY,
  SALE_REPOSITORY,
} from '../../data-access/tokens/repositories.tokens';
import { Customer, Product, customerDisplayName } from '../../data-access/models';
import { decimalToMillis, millisToDecimal, priceLine } from '../../data-access/sales/sale-money';
import { formatMoney } from '../../shared/format/catalog-price';
import {
  FleetSearchSelectComponent,
  FleetSearchSelectOption,
} from '../../shared/forms/fleet-search-select';
import { FleetPageHeaderComponent } from '../../shared/page-header/fleet-page-header';
import { FleetSkeletonComponent } from '../../shared/skeleton/fleet-skeleton';
import { saleActorFromUser } from './utils/sale-actor';

interface DraftLine {
  productId: string;
  name: string;
  sku: string;
  unit: string;
  quantity: string;
  unitPriceMinor: number;
  currencyCode: string;
  stockLabel: string;
}

@Component({
  selector: 'app-sale-form-page',
  imports: [
    FormsModule,
    RouterLink,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    FleetSearchSelectComponent,
    FleetPageHeaderComponent,
    FleetSkeletonComponent,
  ],
  templateUrl: './sale-form.page.html',
  styleUrl: './sale-form.page.scss',
})
export class SaleFormPage implements OnInit {
  private readonly auth = inject(AuthService);
  private readonly sales = inject(SALE_REPOSITORY);
  private readonly customersRepo = inject(CUSTOMER_REPOSITORY);
  private readonly inventory = inject(INVENTORY_REPOSITORY);
  private readonly permissions = inject(PermissionService);
  private readonly router = inject(Router);

  readonly listPath = APP_ROUTES.sales;
  readonly canConfirm = this.permissions.can(FleetPermission.SalesConfirm);
  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly error = signal<string | null>(null);
  readonly customers = signal<Customer[]>([]);
  readonly products = signal<Product[]>([]);
  readonly lines = signal<DraftLine[]>([]);
  readonly currencyCode = signal('COP');
  customerId = '';
  finalConsumer = false;
  search = '';
  productId = '';
  quantity = '1';
  private savedId: string | null = null;

  visibleProducts(): Product[] {
    const term = this.search.trim().toLowerCase();
    return this.products()
      .filter((product) => product.status === 'ACTIVE' && Number.isSafeInteger(product.price))
      .filter((product) => !term || `${product.name} ${product.sku}`.toLowerCase().includes(term));
  }

  readonly customerSelectOptions = computed<FleetSearchSelectOption[]>(() =>
    this.customers().map((customer) => ({
      value: customer.id,
      label: customerDisplayName(customer),
    })),
  );

  readonly productSelectOptions = computed<FleetSearchSelectOption[]>(() =>
    this.visibleProducts().map((product) => ({
      value: product.id,
      label: `${product.name} · ${product.sku} · ${this.money(product.price || 0, this.currencyCode())} / ${product.unit} · Disponible ${product.stock}`,
    })),
  );

  readonly totals = computed(() => {
    let gross = 0;
    let discount = 0;
    let total = 0;
    let invalid = false;
    for (const line of this.lines()) {
      try {
        const amounts = priceLine({
          quantityMillis: decimalToMillis(line.quantity),
          unitPriceMinor: line.unitPriceMinor,
          discountMinor: 0,
        });
        gross += amounts.grossMinor;
        discount += amounts.discountMinor;
        total += amounts.lineTotalMinor;
      } catch {
        invalid = true;
      }
    }
    return { gross, discount, total, invalid, currencyCode: this.currencyCode() };
  });

  readonly money = formatMoney;
  readonly customerName = customerDisplayName;

  ngOnInit(): void {
    const businessId = this.auth.businessId();
    this.customersRepo.list(businessId, { pageSize: 100 }).subscribe({
      next: (page) => this.customers.set(page.items.filter((item) => item.status === 'ACTIVE')),
      error: () => this.customers.set([]),
    });
    this.inventory.listProducts(businessId, { pageSize: 200 }).subscribe({
      next: (page) => {
        this.products.set(page.items);
        this.loading.set(false);
      },
      error: (error: Error) => {
        this.error.set(error.message);
        this.loading.set(false);
      },
    });
  }

  addProduct(): void {
    this.error.set(null);
    const product = this.products().find((item) => item.id === this.productId);
    if (!product || !Number.isSafeInteger(product.price)) {
      this.error.set('Elige un producto activo con precio de catálogo.');
      return;
    }
    try {
      decimalToMillis(this.quantity);
    } catch (error) {
      this.error.set((error as Error).message);
      return;
    }
    this.lines.update((current) => {
      const existing = current.find((item) => item.productId === product.id);
      if (existing) {
        const millis = decimalToMillis(existing.quantity) + decimalToMillis(this.quantity);
        return current.map((item) =>
          item.productId === product.id ? { ...item, quantity: millisToDecimal(millis) } : item,
        );
      }
      return [
        ...current,
        {
          productId: product.id,
          name: product.name,
          sku: product.sku,
          unit: product.unit,
          quantity: this.quantity,
          unitPriceMinor: product.price as number,
          currencyCode: this.currencyCode(),
          stockLabel: `${product.stock} ${product.unit}`,
        },
      ];
    });
    this.productId = '';
    this.quantity = '1';
  }

  setQuantity(productId: string, quantity: string): void {
    this.lines.update((current) =>
      current.map((item) => (item.productId === productId ? { ...item, quantity } : item)),
    );
  }

  remove(productId: string): void {
    this.lines.update((current) => current.filter((item) => item.productId !== productId));
  }

  async save(confirmSale: boolean): Promise<void> {
    this.error.set(null);
    if (!this.finalConsumer && !this.customerId) {
      this.error.set('Selecciona un cliente o marca consumidor final.');
      return;
    }
    if (!this.lines().length) {
      this.error.set('Agrega al menos un producto.');
      return;
    }
    this.saving.set(true);
    const actor = saleActorFromUser(this.auth.requireUser());
    try {
      if (!this.savedId) {
        const draft = await firstValueFrom(
          this.sales.createDraft(
            this.auth.businessId(),
            {
              customerKind: this.finalConsumer ? 'FINAL_CONSUMER' : 'REGISTERED',
              customerId: this.finalConsumer ? undefined : this.customerId,
              lines: this.lines().map((line) => ({
                productId: line.productId,
                quantity: line.quantity,
              })),
            },
            actor,
          ),
        );
        this.savedId = draft.id;
        this.currencyCode.set(draft.currencyCode);
      }
      if (confirmSale) {
        await firstValueFrom(this.sales.confirm(this.auth.businessId(), this.savedId, actor));
      }
      await this.router.navigateByUrl(saleDetailPath(this.savedId));
    } catch (error) {
      this.error.set((error as Error).message);
    } finally {
      this.saving.set(false);
    }
  }
}
