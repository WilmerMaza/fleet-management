/**
 * Listado de ventas directas.
 *
 * La búsqueda, el estado y el pago se consultan en el repositorio. Las fechas
 * y el cliente viven en esta pantalla porque el filtro compartido no tiene
 * fechas. El número es shared element con el H1 del detalle (KMDS-006).
 */
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { AuthService } from '../../core/auth/auth.service';
import { APP_ROUTES, saleDetailPath } from '../../core/navigation/routes';
import { PermissionService } from '../../core/permissions/permission.service';
import { FleetPermission } from '../../core/permissions/permissions';
import { CUSTOMER_REPOSITORY, SALE_REPOSITORY } from '../../data-access/tokens/repositories.tokens';
import { Customer, Sale, customerDisplayName } from '../../data-access/models';
import { FleetBadgeComponent } from '../../shared/badge/fleet-badge';
import { FleetEmptyStateComponent } from '../../shared/empty-state/fleet-empty-state';
import { FleetErrorStateComponent } from '../../shared/error-state/fleet-error-state';
import { FleetFilterValues } from '../../shared/filters/fleet-filters.models';
import { FleetFiltersComponent } from '../../shared/filters/fleet-filters';
import { formatMoney } from '../../shared/format/catalog-price';
import {
  FleetSearchSelectComponent,
  FleetSearchSelectOption,
} from '../../shared/forms/fleet-search-select';
import { FleetPageHeaderComponent } from '../../shared/page-header/fleet-page-header';
import { FleetSkeletonComponent } from '../../shared/skeleton/fleet-skeleton';
import {
  FleetTableColumn,
  FleetTablePageEvent,
  FleetTableSortEvent,
} from '../../shared/table/fleet-table.models';
import { FleetTableComponent } from '../../shared/table/fleet-table';
import { millisToDecimal } from '../../data-access/sales/sale-money';
import { entityTransitionName } from '../../shared/motion/fleet-entity-preview';
import { saleActorFromUser } from './utils/sale-actor';
import { salePreviewState } from './utils/sale-preview';

@Component({
  selector: 'app-sales-page',
  imports: [
    FormsModule,
    RouterLink,
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatProgressBarModule,
    FleetBadgeComponent,
    FleetPageHeaderComponent,
    FleetFiltersComponent,
    FleetSearchSelectComponent,
    FleetTableComponent,
    FleetSkeletonComponent,
    FleetEmptyStateComponent,
    FleetErrorStateComponent,
  ],
  templateUrl: './sales.page.html',
  styleUrl: './sales.page.scss',
})
export class SalesPage implements OnInit {
  private readonly auth = inject(AuthService);
  private readonly sales = inject(SALE_REPOSITORY);
  private readonly customersRepo = inject(CUSTOMER_REPOSITORY);
  private readonly permissions = inject(PermissionService);
  private readonly router = inject(Router);

  readonly newPath = APP_ROUTES.salesNew;
  readonly canCreate = this.permissions.can(FleetPermission.SalesCreate);
  readonly loading = signal(true);
  readonly loaded = signal(false);
  readonly loadError = signal<string | null>(null);
  readonly items = signal<Sale[]>([]);
  readonly total = signal(0);
  /** Recarga con datos previos: barra, no skeleton (evita flash al filtrar). */
  readonly reloading = computed(() => this.loading() && this.loaded());
  readonly customers = signal<Customer[]>([]);
  readonly pageIndex = signal(0);
  readonly pageSize = signal(25);
  readonly sortBy = signal('openedAt');
  readonly sortDir = signal<'asc' | 'desc'>('desc');
  readonly filters = signal<FleetFilterValues>({ search: '', status: '', payment: '' });
  dateFrom = '';
  dateTo = '';
  customerId = '';

  readonly filterControls = [
    { key: 'search', label: 'Buscar', type: 'text' as const, placeholder: 'Número o cliente' },
    {
      key: 'status',
      label: 'Estado',
      type: 'select' as const,
      options: [
        { value: 'DRAFT', label: 'Borrador' },
        { value: 'CONFIRMED', label: 'Confirmada' },
        { value: 'CANCELLED', label: 'Cancelada' },
      ],
    },
    {
      key: 'payment',
      label: 'Pago',
      type: 'select' as const,
      options: [
        { value: 'PENDING', label: 'Pendiente' },
        { value: 'PARTIAL', label: 'Pago parcial' },
        { value: 'PAID', label: 'Pagada' },
      ],
    },
  ];

  readonly columns: FleetTableColumn<Sale>[] = [
    {
      key: 'saleNumber',
      card: 'title',
      header: 'Número',
      ord: 'saleNumber',
      value: (row) => row.saleNumber,
      link: (row) => saleDetailPath(row.id),
      linkState: (row) => salePreviewState(row),
      viewTransitionName: (row) => entityTransitionName('sale', row.id),
    },
    {
      key: 'openedAt',
      card: 'meta',
      header: 'Fecha',
      ord: 'openedAt',
      value: (row) => new Date(row.createdAt).toLocaleString('es-CO'),
    },
    { key: 'customer', header: 'Cliente', value: (row) => row.customer.displayName },
    {
      key: 'products',
      header: 'Productos',
      value: (row) =>
        row.lines
          .map((line) => `${millisToDecimal(line.quantityMillis)} ${line.productName}`)
          .join(', '),
    },
    {
      key: 'totalMinor',
      card: 'meta',
      header: 'Total',
      ord: 'totalMinor',
      value: (row) => formatMoney(row.totalMinor, row.currencyCode, row.currencyScale),
    },
    {
      key: 'status',
      card: 'badge',
      header: 'Venta',
      type: 'badge',
      value: (row) => saleStatusLabel(row.status),
      cellClass: (row) => saleStatusTone(row.status),
    },
    {
      key: 'paymentStatus',
      card: 'badge',
      header: 'Pago',
      type: 'badge',
      value: (row) => paymentStatusLabel(row.paymentStatus),
    },
    { key: 'billing', header: 'Facturación', value: () => 'Sin factura' },
    { key: 'owner', header: 'Responsable', value: (row) => row.createdByName || '—' },
  ];

  readonly customerName = customerDisplayName;
  readonly customerFilterOptions = computed<FleetSearchSelectOption[]>(() => [
    { value: '', label: 'Todos' },
    ...this.customers().map((customer) => ({
      value: customer.id,
      label: customerDisplayName(customer),
    })),
  ]);

  ngOnInit(): void {
    this.customersRepo.list(this.auth.businessId(), { pageSize: 100 }).subscribe({
      next: (page) => this.customers.set(page.items),
      error: () => this.customers.set([]),
    });
    this.reload();
  }

  onFiltersChange(values: FleetFilterValues): void {
    this.filters.set(values);
    this.pageIndex.set(0);
    this.reload();
  }

  onFiltersCleared(): void {
    this.dateFrom = '';
    this.dateTo = '';
    this.customerId = '';
    this.filters.set({ search: '', status: '', payment: '' });
    this.pageIndex.set(0);
    this.reload();
  }

  applyExtra(): void {
    this.pageIndex.set(0);
    this.reload();
  }

  onPageChange(event: FleetTablePageEvent): void {
    this.pageIndex.set(event.pageIndex);
    this.pageSize.set(event.pageSize);
    this.reload();
  }

  onSortChange(event: FleetTableSortEvent): void {
    this.sortBy.set(event.sortBy);
    this.sortDir.set(event.sortDir);
    this.pageIndex.set(0);
    this.reload();
  }

  open(row: Sale): void {
    void this.router.navigateByUrl(saleDetailPath(row.id), { state: salePreviewState(row) });
  }

  openNew(): void {
    void this.router.navigateByUrl(this.newPath);
  }

  detailPath(id: string): string {
    return saleDetailPath(id);
  }

  label(status: Sale['status']): string {
    return saleStatusLabel(status);
  }

  pay(status: Sale['paymentStatus']): string {
    return paymentStatusLabel(status);
  }

  money(row: Sale): string {
    return formatMoney(row.totalMinor, row.currencyCode, row.currencyScale);
  }

  reload(): void {
    this.loading.set(true);
    this.loadError.set(null);
    const filters = this.filters();
    this.sales
      .list(
        this.auth.businessId(),
        {
          search: filters['search'],
          status: (filters['status'] || undefined) as Sale['status'] | undefined,
          paymentStatus: (filters['payment'] || undefined) as Sale['paymentStatus'] | undefined,
          customerId: this.customerId || undefined,
          dateFrom: this.dateFrom || undefined,
          dateTo: this.dateTo || undefined,
          page: this.pageIndex() + 1,
          pageSize: this.pageSize(),
          sortBy: this.sortBy() as 'openedAt' | 'saleNumber' | 'totalMinor' | 'status',
          sortDir: this.sortDir(),
        },
        saleActorFromUser(this.auth.requireUser()),
      )
      .subscribe({
        next: (page) => {
          this.items.set(page.items);
          this.total.set(page.total);
          this.loaded.set(true);
          this.loading.set(false);
        },
        error: (error: Error) => {
          this.loadError.set(error.message);
          this.loading.set(false);
        },
      });
  }
}

export function saleStatusLabel(status: Sale['status']): string {
  if (status === 'DRAFT') return 'Borrador';
  if (status === 'CONFIRMED') return 'Confirmada';
  return 'Cancelada';
}

export function paymentStatusLabel(status: Sale['paymentStatus']): string {
  if (status === 'PAID') return 'Pagada';
  if (status === 'PARTIAL') return 'Pago parcial';
  return 'Pendiente';
}

function saleStatusTone(status: Sale['status']): string {
  if (status === 'CONFIRMED') return 'tone-ok';
  if (status === 'CANCELLED') return 'tone-muted';
  return 'tone-info';
}
