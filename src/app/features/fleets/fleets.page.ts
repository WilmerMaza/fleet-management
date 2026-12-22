/**
 * Listado de flotas paginado. Sin detalle embebido.
 *
 * Una tubería (`switchMap`) descarta respuestas obsoletas. El contexto vive
 * en la URL y en `FleetListStateService` para volver desde el detalle.
 *
 * Relacionados: FLEETS_SPEC.md, docs/api-contracts/04-fleets.md.
 */
import { Component, computed, DestroyRef, inject, signal } from '@angular/core';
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
import { APP_ROUTES, fleetDetailPath, fleetEditPath } from '../../core/navigation/routes';
import { PermissionService } from '../../core/permissions/permission.service';
import { FleetPermission } from '../../core/permissions/permissions';
import {
  CUSTOMER_REPOSITORY,
  FLEET_REPOSITORY,
} from '../../data-access/tokens/repositories.tokens';
import {
  customerDisplayName,
  Fleet,
  FleetListSortBy,
  ListSortDir,
  Paginated,
} from '../../data-access/models';
import { FleetEmptyStateComponent } from '../../shared/empty-state/fleet-empty-state';
import { FleetErrorStateComponent } from '../../shared/error-state/fleet-error-state';
import {
  FleetFilterControl,
  FleetFilterOption,
  FleetFilterValues,
} from '../../shared/filters/fleet-filters.models';
import { FleetFiltersComponent } from '../../shared/filters/fleet-filters';
import { FleetPageHeaderComponent } from '../../shared/page-header/fleet-page-header';
import { FleetSkeletonComponent } from '../../shared/skeleton/fleet-skeleton';
import {
  FleetTableAction,
  FleetTablePageEvent,
  FleetTableSortEvent,
} from '../../shared/table/fleet-table.models';
import { FleetTableComponent } from '../../shared/table/fleet-table';
import {
  FLEET_FILTER_CONTROLS,
  FLEET_FILTER_KEYS,
  FLEET_LIST_DEFAULT_PAGE_SIZE,
  FLEET_LIST_LOAD_ERROR,
  FLEET_LIST_PAGE_SIZES,
  FLEET_LIST_SKELETON_ROWS,
  FLEET_PAGE_DESCRIPTION,
  FLEET_READ_ACTIONS,
  FLEET_ROW_ACTIONS,
  FLEET_SEARCH_DEBOUNCE_MS,
  FLEET_SORT_FIELDS,
  FLEET_TABLE_COLUMNS,
  FLEET_WRITE_ACTIONS,
  fleetPreviewState,
} from './constants/fleets-list.constants';
import { FleetListOutcome, FleetListQuery, FleetListRequest } from './models/fleet-list.models';
import { FleetListStateService } from './services/fleet-list-state.service';
import {
  buildFleetListQuery,
  fleetListFilterValues,
  fleetListQueryFromParams,
  fleetListQueryToParams,
  hasFleetListFilters,
  onlySearchChanged,
  queryCriteriaChanged,
  sameFleetListQuery,
} from './utils/fleet-list-query';

@Component({
  selector: 'app-fleets-page',
  imports: [
    RouterLink,
    MatButtonModule,
    MatIconModule,
    MatProgressBarModule,
    FleetPageHeaderComponent,
    FleetFiltersComponent,
    FleetTableComponent,
    FleetSkeletonComponent,
    FleetEmptyStateComponent,
    FleetErrorStateComponent,
  ],
  templateUrl: './fleets.page.html',
  styleUrl: './fleets.page.scss',
})
export class FleetsPage {
  private readonly auth = inject(AuthService);
  private readonly fleetsRepo = inject(FLEET_REPOSITORY);
  private readonly customersRepo = inject(CUSTOMER_REPOSITORY);
  private readonly permissions = inject(PermissionService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly listState = inject(FleetListStateService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly listRequests = new Subject<FleetListRequest>();
  private lastQuery: FleetListQuery = { page: 1, pageSize: FLEET_LIST_DEFAULT_PAGE_SIZE };

  readonly description = FLEET_PAGE_DESCRIPTION;
  readonly skeletonRows = FLEET_LIST_SKELETON_ROWS;
  readonly pageSizeOptions = FLEET_LIST_PAGE_SIZES;
  readonly columns = FLEET_TABLE_COLUMNS;
  readonly newFleetPath = APP_ROUTES.fleetsNew;

  readonly result = signal<Paginated<Fleet> | null>(null);
  readonly appliedQuery = signal<FleetListQuery | null>(null);
  readonly loading = signal(true);
  readonly loadError = signal<string | null>(null);
  readonly filterValues = signal<FleetFilterValues>(fleetListFilterValues({}));
  readonly customerOptions = signal<FleetFilterOption[]>([]);
  readonly activeQuery = signal<FleetListQuery>({
    page: 1,
    pageSize: FLEET_LIST_DEFAULT_PAGE_SIZE,
  });

  readonly canWrite = computed(() => this.permissions.can(FleetPermission.FleetsWrite));
  readonly actions = computed(() => (this.canWrite() ? FLEET_WRITE_ACTIONS : FLEET_READ_ACTIONS));
  readonly filtersActive = computed(() => hasFleetListFilters(this.appliedQuery()));
  readonly filterControls = computed((): FleetFilterControl[] =>
    FLEET_FILTER_CONTROLS.map((ctrl) =>
      ctrl.key === FLEET_FILTER_KEYS.customerId
        ? { ...ctrl, options: this.customerOptions() }
        : ctrl,
    ),
  );
  readonly items = computed(() => this.result()?.items ?? []);
  readonly isEmpty = computed(() => this.result()?.items.length === 0);
  readonly reloading = computed(() => this.loading() && this.result() !== null);
  readonly total = computed(() => this.result()?.total ?? 0);
  readonly pageSize = computed(() => this.result()?.pageSize ?? FLEET_LIST_DEFAULT_PAGE_SIZE);
  readonly pageIndex = computed(() => (this.result()?.page ?? 1) - 1);
  readonly showPaginator = computed(() => this.total() > this.pageSize());
  readonly sortBy = computed((): FleetListSortBy => this.activeQuery().sortBy ?? 'name');
  readonly sortDir = computed((): ListSortDir => this.activeQuery().sortDir ?? 'asc');
  readonly resultSummary = computed(() => {
    if (!this.result()) {
      return null;
    }
    const total = this.total();
    return `${total.toLocaleString('es-CO')} ${total === 1 ? 'flota' : 'flotas'}`;
  });

  constructor() {
    this.customersRepo
      .list(this.auth.businessId(), { page: 1, pageSize: 100, status: 'ACTIVE' })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (page) =>
          this.customerOptions.set(
            page.items
              .filter((c) => c.type === 'COMPANY')
              .map((c) => ({ value: c.id, label: customerDisplayName(c) }))
              .sort((a, b) => a.label.localeCompare(b.label, 'es')),
          ),
        error: () => this.customerOptions.set([]),
      });

    const initialQuery = fleetListQueryFromParams(this.route.snapshot.queryParamMap);
    this.filterValues.set(fleetListFilterValues(initialQuery));
    const initial: FleetListRequest = { query: initialQuery, debounce: false, force: false };

    this.listRequests
      .pipe(
        startWith(initial),
        switchMap((request) =>
          request.debounce ? timer(FLEET_SEARCH_DEBOUNCE_MS).pipe(map(() => request)) : of(request),
        ),
        distinctUntilChanged(
          (previous, current) =>
            !current.force && sameFleetListQuery(previous.query, current.query),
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
      .pipe(skip(1), map(fleetListQueryFromParams), takeUntilDestroyed())
      .subscribe((query) => {
        if (sameFleetListQuery(query, this.lastQuery)) {
          return;
        }
        this.filterValues.set(fleetListFilterValues(query));
        this.listRequests.next({ query, debounce: false, force: false });
      });
  }

  onFiltersChange(values: FleetFilterValues): void {
    const debounce = onlySearchChanged(this.filterValues(), values);
    this.filterValues.set(values);
    this.requestPage(1, { debounce });
  }

  onFiltersCleared(): void {
    this.requestPage(1, { sortBy: 'name', sortDir: 'asc' });
  }

  onSortChange(event: FleetTableSortEvent): void {
    const sortBy = FLEET_SORT_FIELDS.includes(event.sortBy as FleetListSortBy)
      ? (event.sortBy as FleetListSortBy)
      : 'name';
    this.requestPage(1, { sortBy, sortDir: event.sortDir });
  }

  onPageChange(event: FleetTablePageEvent): void {
    const sizeChanged =
      event.pageSize !== (this.lastQuery.pageSize ?? FLEET_LIST_DEFAULT_PAGE_SIZE);
    this.requestPage(sizeChanged ? 1 : event.pageIndex + 1, { pageSize: event.pageSize });
  }

  retry(): void {
    this.listRequests.next({ query: this.lastQuery, debounce: false, force: true });
  }

  onAction(event: { action: FleetTableAction<Fleet>; row: Fleet }): void {
    if (event.action.id === FLEET_ROW_ACTIONS.view) {
      this.openDetail(event.row);
    }
    if (event.action.id === FLEET_ROW_ACTIONS.edit) {
      void this.router.navigateByUrl(fleetEditPath(event.row.id));
    }
  }

  onRowClick(row: Fleet): void {
    this.openDetail(row);
  }

  private openDetail(row: Fleet): void {
    void this.router.navigateByUrl(fleetDetailPath(row.id), { state: fleetPreviewState(row) });
  }

  goNew(): void {
    void this.router.navigateByUrl(this.newFleetPath);
  }

  private applyOutcome(outcome: FleetListOutcome): void {
    if (!outcome.ok) {
      this.loadError.set(outcome.message);
      this.loading.set(false);
      return;
    }
    const page = outcome.query.page ?? 1;
    if (outcome.page.items.length === 0 && page > 1) {
      const size = outcome.page.pageSize || FLEET_LIST_DEFAULT_PAGE_SIZE;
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
      sortBy?: FleetListSortBy;
      sortDir?: ListSortDir;
    } = {},
  ): void {
    this.listRequests.next({
      query: buildFleetListQuery(
        this.filterValues(),
        page,
        options.pageSize ?? this.lastQuery.pageSize ?? FLEET_LIST_DEFAULT_PAGE_SIZE,
        options.sortBy ?? this.lastQuery.sortBy ?? 'name',
        options.sortDir ?? this.lastQuery.sortDir ?? 'asc',
      ),
      debounce: options.debounce ?? false,
      force: options.force ?? false,
    });
  }

  private syncUrl(query: FleetListQuery): void {
    const current = fleetListQueryFromParams(this.route.snapshot.queryParamMap);
    if (sameFleetListQuery(current, query)) {
      return;
    }
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: fleetListQueryToParams(query),
      replaceUrl: true,
    });
  }

  private fetch(query: FleetListQuery): Observable<FleetListOutcome> {
    return this.fleetsRepo.list(this.auth.businessId(), query).pipe(
      map((page): FleetListOutcome => ({ ok: true, query, page })),
      catchError((err: unknown) =>
        of<FleetListOutcome>({
          ok: false,
          message: err instanceof Error && err.message ? err.message : FLEET_LIST_LOAD_ERROR,
        }),
      ),
    );
  }
}
