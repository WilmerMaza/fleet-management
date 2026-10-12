/**
 * Listado de órdenes de servicio — shared UI Fleet.
 */
import { DatePipe } from '@angular/common';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { PermissionService } from '../../core/permissions/permission.service';
import { FleetPermission } from '../../core/permissions/permissions';
import { SERVICE_ORDER_REPOSITORY } from '../../data-access/tokens/repositories.tokens';
import { ServiceOrder } from '../../data-access/models';
import { FleetEmptyStateComponent } from '../../shared/empty-state/fleet-empty-state';
import { FleetErrorStateComponent } from '../../shared/error-state/fleet-error-state';
import {
  FleetFilterControl,
  FleetFilterValues,
  hasActiveFilters,
} from '../../shared/filters/fleet-filters.models';
import { FleetFiltersComponent } from '../../shared/filters/fleet-filters';
import { FleetSkeletonComponent } from '../../shared/skeleton/fleet-skeleton';
import {
  FleetTableAction,
  FleetTableColumn,
} from '../../shared/table/fleet-table.models';
import { FleetTableComponent } from '../../shared/table/fleet-table';
import {
  SERVICE_ORDER_STATUS_LABEL,
  serviceOrderStatusTone,
} from '../../shared/status/fleet-status-labels';

@Component({
  selector: 'app-orders-page',
  imports: [
    RouterLink,
    FleetFiltersComponent,
    FleetTableComponent,
    FleetSkeletonComponent,
    FleetEmptyStateComponent,
    FleetErrorStateComponent,
  ],
  providers: [DatePipe],
  templateUrl: './orders.page.html',
  styleUrl: './orders.page.scss',
})
export class OrdersPage implements OnInit {
  private readonly auth = inject(AuthService);
  private readonly repo = inject(SERVICE_ORDER_REPOSITORY);
  private readonly router = inject(Router);
  private readonly permissions = inject(PermissionService);
  private readonly datePipe = inject(DatePipe);

  readonly items = signal<ServiceOrder[]>([]);
  readonly loading = signal(true);
  readonly loadError = signal<string | null>(null);
  readonly filterValues = signal<FleetFilterValues>({ search: '', status: '' });

  readonly canWrite = computed(() => this.permissions.can(FleetPermission.OrdersWrite));
  readonly filtersActive = computed(() => hasActiveFilters(this.filterValues()));
  readonly isEmpty = computed(() => !this.loading() && !this.loadError() && this.items().length === 0);

  readonly filterControls: FleetFilterControl[] = [
    {
      key: 'search',
      label: 'Buscar',
      type: 'text',
      placeholder: 'Número de orden…',
    },
    {
      key: 'status',
      label: 'Estado',
      type: 'select',
      options: [
        { value: 'OPEN', label: 'Abierta' },
        { value: 'IN_PROGRESS', label: 'En progreso' },
        { value: 'COMPLETED', label: 'Completada' },
        { value: 'CANCELLED', label: 'Cancelada' },
        { value: 'DRAFT', label: 'Borrador' },
      ],
    },
  ];

  readonly columns: FleetTableColumn<ServiceOrder>[] = [
    {
      key: 'orderNumber',
      header: 'Orden',
      value: (o) => o.orderNumber,
      className: 'col-name',
    },
    {
      key: 'status',
      header: 'Estado',
      type: 'badge',
      value: (o) => SERVICE_ORDER_STATUS_LABEL[o.status] ?? o.status,
      cellClass: (o) => `tone-${serviceOrderStatusTone(o.status)}`,
    },
    {
      key: 'mileage',
      header: 'Km',
      type: 'number',
      value: (o) => o.mileage.toLocaleString('es-CO'),
    },
    {
      key: 'services',
      header: 'Servicios',
      value: (o) => o.items.map((i) => i.serviceTypeName).join(', ') || '—',
    },
    {
      key: 'openedAt',
      header: 'Apertura',
      value: (o) => this.datePipe.transform(o.openedAt, 'short') || '—',
    },
  ];

  readonly actions: FleetTableAction<ServiceOrder>[] = [{ id: 'detail', label: 'Detalle' }];

  ngOnInit(): void {
    this.reload();
  }

  onFiltersChange(values: FleetFilterValues): void {
    this.filterValues.set(values);
    this.reload();
  }

  reload(): void {
    this.loading.set(true);
    this.loadError.set(null);
    const f = this.filterValues();
    this.repo.list(this.auth.businessId()).subscribe({
      next: (r) => {
        let items = r.items;
        if (f['status']) {
          items = items.filter((o) => o.status === f['status']);
        }
        if (f['search']) {
          const q = f['search'].toLowerCase();
          items = items.filter((o) => o.orderNumber.toLowerCase().includes(q));
        }
        this.items.set(items);
        this.loading.set(false);
      },
      error: (err: Error) => {
        this.loadError.set(err.message || 'No se pudieron cargar las órdenes.');
        this.loading.set(false);
      },
    });
  }

  onAction(event: { action: FleetTableAction<ServiceOrder>; row: ServiceOrder }): void {
    if (event.action.id === 'detail') {
      void this.router.navigate(['/app/orders', event.row.id]);
    }
  }

  onRowClick(row: ServiceOrder): void {
    void this.router.navigate(['/app/orders', row.id]);
  }

  goNew(): void {
    void this.router.navigate(['/app/orders/new']);
  }
}
