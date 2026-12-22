/**
 * Inicio del taller, organizado por preguntas y no por módulos:
 *
 * - "¿En qué está el taller?": órdenes en curso (las más antiguas primero) y
 *   últimas completadas. Es el núcleo y funciona sin mantenimiento ni inventario.
 * - "¿Qué necesita atención?": cola única con los pendientes reales de los
 *   módulos habilitados en el negocio (borradores sin abrir, vencidos,
 *   productos en el mínimo, ventas por cobrar/en borrador). Sin pendientes,
 *   la cola no se pinta.
 * - "¿Es un negocio nuevo?": estado de arranque con la primera acción posible
 *   según permisos.
 *
 * Los conteos salen del servidor (`total` con filtro de estado / `lowStock`),
 * nunca de filtrar una página en memoria. Solo se consultan las fuentes que
 * el rol puede ver y cada una falla en aislamiento: una fuente caída no
 * tumba el tablero ni se muestra como cero. El avance del plan de producto
 * queda reservado a SUPER_ADMIN.
 */
import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { RouterLink } from '@angular/router';
import { forkJoin, Observable, of } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { AuthService } from '../../../core/auth/auth.service';
import { APP_ROUTES, orderDetailPath } from '../../../core/navigation/routes';
import { PermissionService } from '../../../core/permissions/permission.service';
import { FleetPermission } from '../../../core/permissions/permissions';
import { MaintenanceSchedule, Product, ServiceOrder } from '../../../data-access/models';
import { SaleActor, SaleRepository } from '../../../data-access/repositories/sale.repository';
import {
  CUSTOMER_REPOSITORY,
  INVENTORY_REPOSITORY,
  MAINTENANCE_REPOSITORY,
  SALE_REPOSITORY,
  SERVICE_ORDER_REPOSITORY,
  VEHICLE_REPOSITORY,
} from '../../../data-access/tokens/repositories.tokens';
import { FleetBadgeComponent } from '../../../shared/badge/fleet-badge';
import { FleetErrorStateComponent } from '../../../shared/error-state/fleet-error-state';
import {
  FLEET_DATE_FORMAT,
  formatFleetDateDisplay,
} from '../../../shared/format/fleet-date-format';
import { FleetPageHeaderComponent } from '../../../shared/page-header/fleet-page-header';
import { FleetSkeletonComponent } from '../../../shared/skeleton/fleet-skeleton';
import {
  SERVICE_ORDER_STATUS_LABEL,
  serviceOrderStatusTone,
} from '../../../shared/status/fleet-status-labels';
import { planStats } from '../../plan/plan.data';

/** Filas visibles en las listas del inicio; el resto vive en su módulo. */
const LIST_LIMIT = 5;
const RECENT_COMPLETED_LIMIT = 3;
const DAY_MS = 86_400_000;

interface ActiveOrders {
  open: number;
  inProgress: number;
  /** Borradores creados y aún sin abrir: cola de recepción, no de taller. */
  drafts: number;
  /** Las más antiguas primero: son las que más llevan esperando. */
  oldest: ServiceOrder[];
  /** Últimas completadas (por última actividad), con su fecha de cierre. */
  recentCompleted: ServiceOrder[];
}

interface LowStock {
  total: number;
  items: Product[];
}

interface Maintenance {
  overdue: number;
  upcoming: number;
  /** Próximo vencimiento por fecha entre los programas próximos, si existe. */
  nextDueDate: string | null;
}

interface SalesSummary {
  drafts: number;
  /** Confirmadas sin pago completo (pendiente + parcial). */
  unpaid: number;
}

/** `null` = sin permiso, módulo inactivo o la fuente falló. */
interface DashboardData {
  orders: ActiveOrders | null;
  lowStock: LowStock | null;
  maintenance: Maintenance | null;
  sales: SalesSummary | null;
  customers: number | null;
  vehicles: number | null;
}

type AttentionTone = 'danger' | 'warn' | 'neutral';

interface AttentionItem {
  id: string;
  label: string;
  count: number;
  detail: string;
  route: string;
  tone: AttentionTone;
}

function plural(count: number, one: string, many: string): string {
  return `${count} ${count === 1 ? one : many}`;
}

function sentence(parts: readonly string[]): string {
  if (parts.length <= 1) {
    return parts.join('');
  }
  return `${parts.slice(0, -1).join(', ')} y ${parts[parts.length - 1]}`;
}

function startOfDay(value: Date): number {
  return new Date(value.getFullYear(), value.getMonth(), value.getDate()).getTime();
}

/** Días completos desde una fecha hasta hoy (o `now`), o `null` si no parsea. */
export function daysSince(iso: string, now = new Date()): number | null {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return null;
  }
  return Math.max(0, Math.round((startOfDay(now) - startOfDay(date)) / DAY_MS));
}

/** Días en el taller en palabras de trabajo diario. */
export function daysInShopLabel(openedAt: string, now = new Date()): string {
  const days = daysSince(openedAt, now);
  if (days === null) {
    return '—';
  }
  if (days === 0) {
    return 'Hoy';
  }
  if (days === 1) {
    return 'Ayer';
  }
  return `Hace ${days} días`;
}

@Component({
  selector: 'app-dashboard-page',
  imports: [
    DatePipe,
    DecimalPipe,
    MatButtonModule,
    RouterLink,
    FleetBadgeComponent,
    FleetPageHeaderComponent,
    FleetSkeletonComponent,
    FleetErrorStateComponent,
  ],
  templateUrl: './dashboard.page.html',
  styleUrl: './dashboard.page.scss',
})
export class DashboardPage implements OnInit {
  private readonly auth = inject(AuthService);
  private readonly permissions = inject(PermissionService);
  private readonly customers = inject(CUSTOMER_REPOSITORY);
  private readonly vehicles = inject(VEHICLE_REPOSITORY);
  private readonly orders = inject(SERVICE_ORDER_REPOSITORY);
  private readonly inventory = inject(INVENTORY_REPOSITORY);
  private readonly maintenance = inject(MAINTENANCE_REPOSITORY);
  private readonly sales = inject<SaleRepository>(SALE_REPOSITORY);

  readonly routes = APP_ROUTES;
  readonly dateFormat = FLEET_DATE_FORMAT;
  readonly statusLabel = SERVICE_ORDER_STATUS_LABEL;
  readonly statusTone = serviceOrderStatusTone;
  readonly orderPath = orderDetailPath;
  readonly daysInShop = daysInShopLabel;

  readonly plan = planStats();
  /** El avance del plan de producto es solo para la vista de SUPER_ADMIN. */
  readonly isSuperAdmin = computed(() => this.auth.user()?.platformRole === 'SUPER_ADMIN');

  readonly canOrders = computed(() => this.permissions.hasAny([FleetPermission.NavOrders]));
  readonly canCreateOrder = computed(() => this.permissions.hasAny([FleetPermission.OrdersWrite]));
  readonly canCreateVehicle = computed(() =>
    this.permissions.hasAny([FleetPermission.VehiclesWrite]),
  );
  readonly canCreateCustomer = computed(() =>
    this.permissions.hasAny([FleetPermission.CustomersWrite]),
  );
  readonly canCustomers = computed(() => this.permissions.hasAny([FleetPermission.NavCustomers]));
  readonly canVehicles = computed(() => this.permissions.hasAny([FleetPermission.NavVehicles]));

  // Módulos opcionales: solo cuentan si el plan del negocio los tiene activos
  // (los permisos ya vienen filtrados por `enabledModules`; esto lo explicita).
  readonly canInventory = computed(
    () =>
      this.permissions.hasAny([FleetPermission.NavInventory]) &&
      this.permissions.isModuleEnabled('inventory'),
  );
  readonly canMaintenance = computed(
    () =>
      this.permissions.hasAny([FleetPermission.NavMaintenance]) &&
      this.permissions.isModuleEnabled('maintenance'),
  );
  readonly canSales = computed(
    () =>
      this.permissions.hasAny([FleetPermission.NavSales]) &&
      this.permissions.isModuleEnabled('sales'),
  );

  readonly loading = signal(true);
  readonly loadError = signal<string | null>(null);
  readonly data = signal<DashboardData | null>(null);

  /** Cola única de pendientes reales; vacía si no hay nada que atender. */
  readonly attentionItems = computed<AttentionItem[]>(() => {
    const data = this.data();
    if (!data) {
      return [];
    }
    const items: AttentionItem[] = [];
    const maintenance = data.maintenance;
    if (maintenance && maintenance.overdue > 0) {
      items.push({
        id: 'overdue',
        label: 'Mantenimientos vencidos',
        count: maintenance.overdue,
        detail: 'Contactar al cliente',
        route: APP_ROUTES.maintenance,
        tone: 'danger',
      });
    }
    if (data.orders && data.orders.drafts > 0) {
      items.push({
        id: 'drafts',
        label: 'Borradores sin abrir',
        count: data.orders.drafts,
        detail: 'Órdenes creadas sin abrir',
        route: APP_ROUTES.orders,
        tone: 'neutral',
      });
    }
    if (data.lowStock && data.lowStock.total > 0) {
      items.push({
        id: 'low-stock',
        label: 'Productos en el mínimo',
        count: data.lowStock.total,
        detail: 'En o bajo el mínimo',
        route: APP_ROUTES.inventory,
        tone: 'warn',
      });
    }
    if (data.sales && data.sales.unpaid > 0) {
      items.push({
        id: 'sales-unpaid',
        label: 'Ventas por cobrar',
        count: data.sales.unpaid,
        detail: 'Confirmadas sin pago completo',
        route: APP_ROUTES.sales,
        tone: 'warn',
      });
    }
    if (data.sales && data.sales.drafts > 0) {
      items.push({
        id: 'sales-drafts',
        label: 'Ventas en borrador',
        count: data.sales.drafts,
        detail: 'Aún no confirmadas',
        route: APP_ROUTES.sales,
        tone: 'neutral',
      });
    }
    if (maintenance && maintenance.upcoming > 0) {
      items.push({
        id: 'upcoming',
        label: 'Mantenimientos próximos',
        count: maintenance.upcoming,
        detail: maintenance.nextDueDate
          ? `El próximo vence el ${formatFleetDateDisplay(maintenance.nextDueDate)}`
          : 'Por kilometraje o fecha',
        route: APP_ROUTES.maintenance,
        tone: 'neutral',
      });
    }
    return items;
  });

  /** Respuesta principal bajo el título: el hallazgo más importante del día. */
  readonly finding = computed(() => {
    const data = this.data();
    if (!data) {
      return 'Resumen operativo del taller.';
    }
    const alerts: string[] = [];
    if (data.maintenance && data.maintenance.overdue > 0) {
      alerts.push(
        plural(data.maintenance.overdue, 'mantenimiento vencido', 'mantenimientos vencidos'),
      );
    }
    if (data.orders && data.orders.drafts > 0) {
      alerts.push(plural(data.orders.drafts, 'borrador sin abrir', 'borradores sin abrir'));
    }
    if (data.lowStock && data.lowStock.total > 0) {
      alerts.push(plural(data.lowStock.total, 'producto en el mínimo', 'productos en el mínimo'));
    }
    if (data.sales && data.sales.unpaid > 0) {
      alerts.push(plural(data.sales.unpaid, 'venta por cobrar', 'ventas por cobrar'));
    }
    if (alerts.length) {
      return `Requiere atención: ${sentence(alerts)}.`;
    }

    const orders = data.orders;
    const active = orders ? orders.open + orders.inProgress : 0;
    if (active > 0) {
      const oldest = orders?.oldest[0];
      const days = oldest ? daysSince(oldest.openedAt) : null;
      const age =
        days !== null && days >= 2 ? ` La más antigua lleva ${days} días en el taller.` : '';
      return `Sin alertas. ${plural(active, 'orden en curso', 'órdenes en curso')}.${age}`;
    }
    const lastCompleted = orders?.recentCompleted[0];
    if (lastCompleted) {
      const closedOn = formatFleetDateDisplay(lastCompleted.closedAt ?? lastCompleted.updatedAt);
      return `Sin trabajo en curso. La última orden se completó el ${closedOn}.`;
    }
    return 'Todavía no hay movimiento registrado.';
  });

  /** Negocio sin movimiento: se ofrece la primera acción en vez de ceros. */
  readonly showOnboarding = computed(() => {
    const data = this.data();
    if (!data || this.attentionItems().length > 0) {
      return false;
    }
    const orders = data.orders;
    const active = orders ? orders.open + orders.inProgress : 0;
    if (active > 0 || (orders?.recentCompleted.length ?? 0) > 0) {
      return false;
    }
    return this.canCreateOrder() || this.canCreateVehicle() || this.canCreateCustomer();
  });

  readonly baseLine = computed(() => {
    const data = this.data();
    return {
      customers: this.canCustomers() ? (data?.customers ?? null) : undefined,
      vehicles: this.canVehicles() ? (data?.vehicles ?? null) : undefined,
    };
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
      orders: this.canOrders() ? this.loadOrders(businessId) : of(null),
      lowStock: this.canInventory() ? this.loadLowStock(businessId) : of(null),
      maintenance: this.canMaintenance() ? this.loadMaintenance(businessId) : of(null),
      sales: this.canSales() ? this.loadSales(businessId) : of(null),
      customers: this.canCustomers()
        ? this.total(this.customers.list(businessId, { pageSize: 1 }))
        : of(null),
      vehicles: this.canVehicles()
        ? this.total(this.vehicles.list(businessId, { pageSize: 1 }))
        : of(null),
    }).subscribe({
      next: (data) => {
        this.data.set(data);
        this.loading.set(false);
      },
      error: () => {
        this.loadError.set('No se pudieron cargar los indicadores. Intenta de nuevo.');
        this.loading.set(false);
      },
    });
  }

  private loadOrders(businessId: string): Observable<ActiveOrders | null> {
    const oldestFirst = {
      pageSize: LIST_LIMIT,
      sortBy: 'openedAt',
      sortDir: 'asc',
    } as const;
    return forkJoin({
      open: this.orders.list(businessId, { ...oldestFirst, status: 'OPEN' }),
      inProgress: this.orders.list(businessId, { ...oldestFirst, status: 'IN_PROGRESS' }),
      drafts: this.orders.list(businessId, { pageSize: 1, status: 'DRAFT' }),
      recentCompleted: this.orders.list(businessId, {
        pageSize: RECENT_COMPLETED_LIMIT,
        sortBy: 'updatedAt',
        sortDir: 'desc',
        status: 'COMPLETED',
      }),
    }).pipe(
      map(({ open, inProgress, drafts, recentCompleted }) => ({
        open: open.total,
        inProgress: inProgress.total,
        drafts: drafts.total,
        oldest: [...open.items, ...inProgress.items]
          .sort((a, b) => a.openedAt.localeCompare(b.openedAt))
          .slice(0, LIST_LIMIT),
        recentCompleted: recentCompleted.items,
      })),
      catchError(() => of(null)),
    );
  }

  private loadLowStock(businessId: string): Observable<LowStock | null> {
    return this.inventory
      .listProducts(businessId, { lowStock: true, pageSize: LIST_LIMIT, status: 'ACTIVE' })
      .pipe(
        map((page) => ({ total: page.total, items: page.items })),
        catchError(() => of(null)),
      );
  }

  private loadMaintenance(businessId: string): Observable<Maintenance | null> {
    return this.maintenance.evaluate(businessId).pipe(
      map((schedules: MaintenanceSchedule[]) => {
        const upcoming = schedules.filter((s) => s.status === 'UPCOMING');
        const nextDueDate = upcoming
          .map((s) => s.nextDueDate)
          .filter((d): d is string => Boolean(d))
          .sort()[0];
        return {
          overdue: schedules.filter((s) => s.status === 'OVERDUE').length,
          upcoming: upcoming.length,
          nextDueDate: nextDueDate ?? null,
        };
      }),
      catchError(() => of(null)),
    );
  }

  private loadSales(businessId: string): Observable<SalesSummary | null> {
    const user = this.auth.user();
    if (!user) {
      return of(null);
    }
    const actor: SaleActor = { actorUserId: user.id, roleCodes: user.roleCodes };
    return forkJoin({
      drafts: this.sales.list(businessId, { pageSize: 1, status: 'DRAFT' }, actor),
      pending: this.sales.list(businessId, { pageSize: 1, paymentStatus: 'PENDING' }, actor),
      partial: this.sales.list(businessId, { pageSize: 1, paymentStatus: 'PARTIAL' }, actor),
    }).pipe(
      map(({ drafts, pending, partial }) => ({
        drafts: drafts.total,
        unpaid: pending.total + partial.total,
      })),
      catchError(() => of(null)),
    );
  }

  private total(source: Observable<{ total: number }>): Observable<number | null> {
    return source.pipe(
      map((page) => page.total),
      catchError(() => of(null)),
    );
  }
}
