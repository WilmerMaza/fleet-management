/**
 * Listado paginado de órdenes de servicio.
 *
 * Una tubería (`switchMap`) descarta respuestas obsoletas. El contexto vive
 * en la URL y en `OrderListStateService` para volver desde el detalle.
 * La búsqueda va al repositorio (conjunto completo, no la página visible).
 *
 * Relacionados: ORDERS_SPEC.md, docs/api-contracts/06-service-orders.md.
 */
import { Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { Observable, of, Subject, timer } from 'rxjs';
import {
  catchError,
  distinctUntilChanged,
  map,
  skip,
  startWith,
  switchMap,
  tap,
} from 'rxjs/operators';
import { AuthService } from '../../core/auth/auth.service';
import { APP_ROUTES, orderDetailPath } from '../../core/navigation/routes';
import { PermissionService } from '../../core/permissions/permission.service';
import { FleetPermission } from '../../core/permissions/permissions';
import { SERVICE_ORDER_REPOSITORY } from '../../data-access/tokens/repositories.tokens';
import {
  ListSortDir,
  Paginated,
  ServiceOrder,
  ServiceOrderListSortBy,
} from '../../data-access/models';
import { FleetBadgeComponent } from '../../shared/badge/fleet-badge';
import { FleetEmptyStateComponent } from '../../shared/empty-state/fleet-empty-state';
import { FleetErrorStateComponent } from '../../shared/error-state/fleet-error-state';
import { FleetFilterValues } from '../../shared/filters/fleet-filters.models';
import { FleetFiltersComponent } from '../../shared/filters/fleet-filters';
import { FleetPageHeaderComponent } from '../../shared/page-header/fleet-page-header';
import { FleetSkeletonComponent } from '../../shared/skeleton/fleet-skeleton';
import { FleetTablePageEvent, FleetTableSortEvent } from '../../shared/table/fleet-table.models';
import { FleetTableComponent } from '../../shared/table/fleet-table';
import {
  SERVICE_ORDER_STATUS_LABEL,
  serviceOrderStatusTone,
} from '../../shared/status/fleet-status-labels';
import {
  ORDER_FILTER_CONTROLS,
  ORDER_LIST_DEFAULT_PAGE_SIZE,
  ORDER_LIST_LOAD_ERROR,
  ORDER_LIST_PAGE_SIZES,
  ORDER_LIST_SKELETON_ROWS,
  ORDER_PAGE_DESCRIPTION,
  ORDER_SEARCH_DEBOUNCE_MS,
  ORDER_SORT_FIELDS,
  ORDER_TABLE_COLUMNS,
} from './constants/orders-list.constants';
import {
  OrderListOutcome,
  OrderListRequest,
  ServiceOrderListQuery,
} from './models/order-list.models';
import { OrderListStateService } from './services/order-list-state.service';
import {
  buildOrderListQuery,
  hasOrderListFilters,
  onlySearchChanged,
  orderListFilterValues,
  orderListQueryFromParams,
  orderListQueryToParams,
  queryCriteriaChanged,
  sameOrderListQuery,
} from './utils/order-list-query';

@Component({
  selector: 'app-orders-page',
  imports: [
    RouterLink,
    MatButtonModule,
    MatIconModule,
    MatProgressBarModule,
    FleetBadgeComponent,
    FleetPageHeaderComponent,
    FleetFiltersComponent,
    FleetTableComponent,
    FleetSkeletonComponent,
    FleetEmptyStateComponent,
    FleetErrorStateComponent,
  ],
  templateUrl: './orders.page.html',
  styleUrl: './orders.page.scss',
})
export class OrdersPage {
  private readonly auth = inject(AuthService);
  private readonly repo = inject(SERVICE_ORDER_REPOSITORY);
  private readonly permissions = inject(PermissionService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly listState = inject(OrderListStateService);
  private readonly listRequests = new Subject<OrderListRequest>();
  private lastQuery: ServiceOrderListQuery = { page: 1, pageSize: ORDER_LIST_DEFAULT_PAGE_SIZE };

  readonly description = ORDER_PAGE_DESCRIPTION;
  readonly skeletonRows = ORDER_LIST_SKELETON_ROWS;
  readonly pageSizeOptions = ORDER_LIST_PAGE_SIZES;
  readonly filterControls = ORDER_FILTER_CONTROLS;
  readonly columns = ORDER_TABLE_COLUMNS;
  readonly newOrderPath = APP_ROUTES.ordersNew;
  readonly statusLabel = SERVICE_ORDER_STATUS_LABEL;
  readonly statusTone = serviceOrderStatusTone;

  readonly result = signal<Paginated<ServiceOrder> | null>(null);
  readonly appliedQuery = signal<ServiceOrderListQuery | null>(null);
  readonly loading = signal(true);
  readonly loadError = signal<string | null>(null);
  readonly filterValues = signal<FleetFilterValues>(orderListFilterValues({}));
  readonly activeQuery = signal<ServiceOrderListQuery>({
    page: 1,
    pageSize: ORDER_LIST_DEFAULT_PAGE_SIZE,
  });

  readonly canWrite = computed(() => this.permissions.can(FleetPermission.OrdersWrite));
  readonly filtersActive = computed(() => hasOrderListFilters(this.appliedQuery()));
  readonly items = computed(() => this.result()?.items ?? []);
  readonly isEmpty = computed(() => this.result()?.items.length === 0);
  readonly reloading = computed(() => this.loading() && this.result() !== null);
  readonly total = computed(() => this.result()?.total ?? 0);
  readonly pageSize = computed(() => this.result()?.pageSize ?? ORDER_LIST_DEFAULT_PAGE_SIZE);
  readonly pageIndex = computed(() => (this.result()?.page ?? 1) - 1);
  readonly showPaginator = computed(() => this.total() > 0);
  readonly sortBy = computed((): ServiceOrderListSortBy => this.activeQuery().sortBy ?? 'openedAt');
  readonly sortDir = computed((): ListSortDir => this.activeQuery().sortDir ?? 'desc');
  readonly resultSummary = computed(() => {
    if (!this.result()) {
      return null;
    }
    const total = this.total();
    const page = this.result()!.page;
    const size = this.pageSize();
    const from = total === 0 ? 0 : (page - 1) * size + 1;
    const to = Math.min(page * size, total);
    return `${from}–${to} de ${total.toLocaleString('es-CO')} ${total === 1 ? 'orden' : 'órdenes'}`;
  });

  constructor() {
    const initialQuery = orderListQueryFromParams(this.route.snapshot.queryParamMap);
    this.filterValues.set(orderListFilterValues(initialQuery));
    const initial: OrderListRequest = { query: initialQuery, debounce: false, force: false };

    this.listRequests
      .pipe(
        startWith(initial),
        switchMap((request) =>
          request.debounce ? timer(ORDER_SEARCH_DEBOUNCE_MS).pipe(map(() => request)) : of(request),
        ),
        distinctUntilChanged(
          (previous, current) =>
            !current.force && sameOrderListQuery(previous.query, current.query),
        ),
        tap(({ query }) => {
          const previous = this.lastQuery;
          this.lastQuery = query;
          this.activeQuery.set(query);
          this.loading.set(true);
          this.loadError.set(null);
          this.listState.save(query);
          this.syncUrl(query);
          if (queryCriteriaChanged(previous, query)) {
            this.result.set(null);
          }
        }),
        switchMap(({ query }) => this.fetch(query)),
        takeUntilDestroyed(),
      )
      .subscribe((outcome) => this.applyOutcome(outcome));

    this.route.queryParamMap
      .pipe(skip(1), map(orderListQueryFromParams), takeUntilDestroyed())
      .subscribe((query) => {
        if (sameOrderListQuery(query, this.lastQuery)) {
          return;
        }
        this.filterValues.set(orderListFilterValues(query));
        this.listRequests.next({ query, debounce: false, force: false });
      });
  }

  onFiltersChange(values: FleetFilterValues): void {
    const debounce = onlySearchChanged(this.filterValues(), values);
    this.filterValues.set(values);
    this.requestPage(1, { debounce });
  }

  onFiltersCleared(): void {
    this.requestPage(1, { sortBy: 'openedAt', sortDir: 'desc' });
  }

  onSortChange(event: FleetTableSortEvent): void {
    const sortBy = ORDER_SORT_FIELDS.includes(event.sortBy as ServiceOrderListSortBy)
      ? (event.sortBy as ServiceOrderListSortBy)
      : 'openedAt';
    this.requestPage(1, { sortBy, sortDir: event.sortDir });
  }

  onPageChange(event: FleetTablePageEvent): void {
    const sizeChanged =
      event.pageSize !== (this.lastQuery.pageSize ?? ORDER_LIST_DEFAULT_PAGE_SIZE);
    this.requestPage(sizeChanged ? 1 : event.pageIndex + 1, { pageSize: event.pageSize });
  }

  retry(): void {
    this.listRequests.next({ query: this.lastQuery, debounce: false, force: true });
  }

  onRowClick(row: ServiceOrder): void {
    void this.router.navigateByUrl(orderDetailPath(row.id));
  }

  goNew(): void {
    void this.router.navigateByUrl(this.newOrderPath);
  }

  openOrder(row: ServiceOrder): void {
    void this.router.navigateByUrl(orderDetailPath(row.id));
  }

  private applyOutcome(outcome: OrderListOutcome): void {
    if (!outcome.ok) {
      this.loadError.set(outcome.message);
      this.loading.set(false);
      return;
    }
    const page = outcome.query.page ?? 1;
    if (outcome.page.items.length === 0 && page > 1) {
      const size = outcome.page.pageSize || ORDER_LIST_DEFAULT_PAGE_SIZE;
      const last = Math.max(1, Math.ceil(outcome.page.total / size));
      const next = last < page ? last : page - 1;
      queueMicrotask(() => this.requestPage(next, { force: true }));
      return;
    }
    this.result.set(outcome.page);
    this.appliedQuery.set(outcome.query);
    this.loading.set(false);
  }

  private requestPage(
    page: number,
    options: {
      debounce?: boolean;
      force?: boolean;
      pageSize?: number;
      sortBy?: ServiceOrderListSortBy;
      sortDir?: ListSortDir;
    } = {},
  ): void {
    this.listRequests.next({
      query: buildOrderListQuery(
        this.filterValues(),
        page,
        options.pageSize ?? this.lastQuery.pageSize ?? ORDER_LIST_DEFAULT_PAGE_SIZE,
        options.sortBy ?? this.lastQuery.sortBy ?? 'openedAt',
        options.sortDir ?? this.lastQuery.sortDir ?? 'desc',
      ),
      debounce: options.debounce ?? false,
      force: options.force ?? false,
    });
  }

  private syncUrl(query: ServiceOrderListQuery): void {
    const current = orderListQueryFromParams(this.route.snapshot.queryParamMap);
    if (sameOrderListQuery(current, query)) {
      return;
    }
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: orderListQueryToParams(query),
      replaceUrl: true,
    });
  }

  private fetch(query: ServiceOrderListQuery): Observable<OrderListOutcome> {
    return this.repo.list(this.auth.businessId(), query).pipe(
      map((page): OrderListOutcome => ({ ok: true, query, page })),
      catchError((err: unknown) =>
        of<OrderListOutcome>({
          ok: false,
          message: err instanceof Error && err.message ? err.message : ORDER_LIST_LOAD_ERROR,
        }),
      ),
    );
  }
}
