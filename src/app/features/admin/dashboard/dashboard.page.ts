/**
 * Indicadores operativos del negocio (clientes, vehículos, órdenes, stock, mant.).
 *
 * Cada fuente falla en aislamiento: un 403 por rol no tumba el tablero completo
 * (usuarios recién invitados con permisos parciales).
 */
import { Component, inject, OnInit, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { RouterLink } from '@angular/router';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { AuthService } from '../../../core/auth/auth.service';
import {
  Customer,
  MaintenanceSchedule,
  Paginated,
  Product,
  ServiceOrder,
  Vehicle,
} from '../../../data-access/models';
import {
  CUSTOMER_REPOSITORY,
  INVENTORY_REPOSITORY,
  MAINTENANCE_REPOSITORY,
  SERVICE_ORDER_REPOSITORY,
  VEHICLE_REPOSITORY,
} from '../../../data-access/tokens/repositories.tokens';
import { FleetErrorStateComponent } from '../../../shared/error-state/fleet-error-state';
import { FleetPageHeaderComponent } from '../../../shared/page-header/fleet-page-header';
import { FleetSkeletonComponent } from '../../../shared/skeleton/fleet-skeleton';
import { planStats } from '../../plan/plan.data';

function emptyPage<T>(): Paginated<T> {
  return { items: [], total: 0, page: 1, pageSize: 25 };
}

@Component({
  selector: 'app-dashboard-page',
  imports: [
    MatButtonModule,
    RouterLink,
    FleetPageHeaderComponent,
    FleetSkeletonComponent,
    FleetErrorStateComponent,
  ],
  templateUrl: './dashboard.page.html',
  styleUrl: './dashboard.page.scss',
})
export class DashboardPage implements OnInit {
  private readonly auth = inject(AuthService);
  private readonly customers = inject(CUSTOMER_REPOSITORY);
  private readonly vehicles = inject(VEHICLE_REPOSITORY);
  private readonly orders = inject(SERVICE_ORDER_REPOSITORY);
  private readonly inventory = inject(INVENTORY_REPOSITORY);
  private readonly maintenance = inject(MAINTENANCE_REPOSITORY);

  readonly plan = planStats();
  readonly loading = signal(true);
  readonly loadError = signal<string | null>(null);

  readonly stats = signal({
    customers: 0,
    vehicles: 0,
    openOrders: 0,
    completedOrders: 0,
    lowStock: 0,
    upcomingMaintenance: 0,
    overdueMaintenance: 0,
  });

  ngOnInit(): void {
    this.reload();
  }

  reload(): void {
    this.loading.set(true);
    this.loadError.set(null);
    const businessId = this.auth.businessId();
    if (!businessId) {
      this.loadError.set('No hay un negocio activo en la sesión. Vuelve a iniciar sesión.');
      this.loading.set(false);
      return;
    }

    forkJoin({
      customers: this.customers.list(businessId).pipe(catchError(() => of(emptyPage<Customer>()))),
      vehicles: this.vehicles.list(businessId).pipe(catchError(() => of(emptyPage<Vehicle>()))),
      orders: this.orders
        .list(businessId, { pageSize: 200 })
        .pipe(catchError(() => of(emptyPage<ServiceOrder>()))),
      products: this.inventory
        .listProducts(businessId)
        .pipe(catchError(() => of(emptyPage<Product>()))),
      maintenance: this.maintenance
        .evaluate(businessId)
        .pipe(catchError(() => of<MaintenanceSchedule[]>([]))),
    }).subscribe({
      next: ({ customers, vehicles, orders, products, maintenance }) => {
        this.stats.set({
          customers: customers.total,
          vehicles: vehicles.total,
          openOrders: orders.items.filter((o) => o.status === 'OPEN' || o.status === 'IN_PROGRESS')
            .length,
          completedOrders: orders.items.filter((o) => o.status === 'COMPLETED').length,
          lowStock: products.items.filter((p) => p.stock <= p.minStock).length,
          upcomingMaintenance: maintenance.filter((m) => m.status === 'UPCOMING').length,
          overdueMaintenance: maintenance.filter((m) => m.status === 'OVERDUE').length,
        });
        this.loading.set(false);
      },
      error: () => {
        this.loadError.set('No se pudieron cargar los indicadores. Intenta de nuevo.');
        this.loading.set(false);
      },
    });
  }
}
