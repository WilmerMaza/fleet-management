/**
 * Listado de clientes con acceso a alta, consulta, edición e (in)activación.
 *
 * Una única tubería RxJS (`requests → debounce condicional → distinct →
 * switchMap(repo.list)`) resuelve la búsqueda con debounce, los filtros y la
 * paginación inmediatos, y descarta respuestas obsoletas. El skeleton solo se
 * muestra en la primera carga; en las recargas la tabla y el paginador siguen
 * montados con `aria-busy` para no perder el foco al paginar (AC-L12).
 *
 * Contexto en la URL (AU-N2): la consulta inicial sale de los query params
 * (`?q=&type=&status=&page=`) y cada consulta enviada se refleja en la URL con
 * `replaceUrl` (sin llenar el historial) y en `CustomerListStateService`, que
 * `customerListContextGuard` usa para restaurarla al volver. Si los query
 * params cambian desde fuera (p. ej. "Clientes" en el menú estando aquí), la
 * página los aplica como una consulta nueva.
 *
 * `fleet-filters` emite todos los valores en cada cambio, así que la página
 * detecta si solo cambió el texto para aplicar el debounce; "Limpiar filtros" llega por
 * `(cleared)` y consulta al instante. El reintento y las recargas tras una
 * escritura fuerzan la consulta aunque sea idéntica a la anterior.
 *
 * Alta y edición son páginas (`/app/customers/new`, `/app/customers/:id/edit`).
 * Inactivar/Activar (DC-10, DC-11) siguen en la fila vía
 * `CustomerActionsService`: tras el cambio se recarga la página actual (si
 * queda vacía y no es la primera, la anterior) y el foco vuelve al trigger de
 * la fila o, si la fila desapareció, al contenedor de resultados.
 *
 * Relacionados: CUSTOMERS_SPEC.md (Listado), CUSTOMERS_CRUD_AUDIT.md,
 * constants/customers-list.constants.ts, utils/customer-list-query.ts.
 */
import {
  afterNextRender,
  Component,
  computed,
  ElementRef,
  inject,
  Injector,
  signal,
  viewChild,
} from '@angular/core';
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
import { APP_ROUTES, customerDetailPath, customerEditPath } from '../../core/navigation/routes';
import { PermissionService } from '../../core/permissions/permission.service';
import { FleetPermission } from '../../core/permissions/permissions';
import { CUSTOMER_REPOSITORY } from '../../data-access/tokens/repositories.tokens';
import { Customer, customerDisplayName, ListSortDir, Paginated } from '../../data-access/models';
import { FleetEmptyStateComponent } from '../../shared/empty-state/fleet-empty-state';
import { FleetErrorStateComponent } from '../../shared/error-state/fleet-error-state';
import { FleetFilterValues } from '../../shared/filters/fleet-filters.models';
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
  CUSTOMER_FILTER_CONTROLS,
  CUSTOMER_LIST_LOAD_ERROR,
  CUSTOMER_LIST_SKELETON_ROWS,
  CUSTOMER_PAGE_DESCRIPTION,
  CUSTOMER_READ_ACTIONS,
  CUSTOMER_ROW_ACTIONS,
  CUSTOMER_SEARCH_DEBOUNCE_MS,
  CUSTOMER_SORT_FIELDS,
  CUSTOMER_TABLE_COLUMNS,
  CUSTOMER_WRITE_ACTIONS,
  CustomerListSortBy,
  customerPreviewState,
} from './constants/customers-list.constants';
import {
  CustomerListOutcome,
  CustomerListQuery,
  CustomerListRequest,
} from './models/customer-list.models';
import { CustomerActionsService } from './services/customer-actions.service';
import { CustomerListStateService } from './services/customer-list-state.service';
import {
  buildCustomerListQuery,
  customerListFilterValues,
  customerListQueryFromParams,
  customerListQueryToParams,
  hasCustomerListFilters,
  onlySearchChanged,
  sameCustomerListQuery,
} from './utils/customer-list-query';

@Component({
  selector: 'app-customers-page',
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
  templateUrl: './customers.page.html',
  styleUrl: './customers.page.scss',
})
export class CustomersPage {
  private readonly auth = inject(AuthService);
  private readonly repo = inject(CUSTOMER_REPOSITORY);
  private readonly permissions = inject(PermissionService);
  private readonly actions = inject(CustomerActionsService);
  private readonly listState = inject(CustomerListStateService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly injector = inject(Injector);

  private readonly table = viewChild(FleetTableComponent);
  private readonly results = viewChild.required<ElementRef<HTMLElement>>('results');

  private readonly listRequests = new Subject<CustomerListRequest>();
  /** Última query enviada al repositorio; "Reintentar" la repite tal cual. */
  private lastQuery: CustomerListQuery = { page: 1 };
  /** Fila cuyo trigger de acciones recibe el foco al terminar la próxima carga. */
  private pendingFocusRowId: string | null = null;

  readonly newCustomerPath = APP_ROUTES.customersNew;
  readonly description = CUSTOMER_PAGE_DESCRIPTION;
  readonly skeletonRows = CUSTOMER_LIST_SKELETON_ROWS;
  readonly filterControls = CUSTOMER_FILTER_CONTROLS;
  readonly columns = CUSTOMER_TABLE_COLUMNS;
  readonly rowLabel = customerDisplayName;

  readonly result = signal<Paginated<Customer> | null>(null);
  /** Query de la respuesta mostrada (decide entre "Sin clientes" y "Sin resultados"). */
  readonly appliedQuery = signal<CustomerListQuery | null>(null);
  readonly loading = signal(true);
  readonly loadError = signal<string | null>(null);
  readonly filterValues = signal<FleetFilterValues>(customerListFilterValues({}));
  readonly currentQuery = signal<CustomerListQuery>({ page: 1 });

  readonly canWrite = computed(() => this.permissions.can(FleetPermission.CustomersWrite));
  readonly rowActions = computed(() =>
    this.canWrite() ? CUSTOMER_WRITE_ACTIONS : CUSTOMER_READ_ACTIONS,
  );
  readonly filtersActive = computed(() => hasCustomerListFilters(this.appliedQuery()));
  readonly items = computed(() => this.result()?.items ?? []);
  readonly isEmpty = computed(() => this.result()?.items.length === 0);
  readonly reloading = computed(() => this.loading() && this.result() !== null);
  readonly total = computed(() => this.result()?.total ?? 0);
  readonly pageSize = computed(() => this.result()?.pageSize ?? 0);
  readonly pageIndex = computed(() => (this.result()?.page ?? 1) - 1);
  readonly showPaginator = computed(() => this.total() > this.pageSize());
  readonly sortBy = computed(() => this.currentQuery().sortBy ?? null);
  readonly sortDir = computed((): ListSortDir => this.currentQuery().sortDir ?? 'asc');
  /** Total real del repositorio; vacío hasta la primera respuesta. */
  readonly resultSummary = computed(() => {
    if (!this.result()) {
      return null;
    }
    const total = this.total();
    return `${total.toLocaleString('es-CO')} ${total === 1 ? 'cliente' : 'clientes'}`;
  });

  constructor() {
    const initialQuery = customerListQueryFromParams(this.route.snapshot.queryParamMap);
    this.filterValues.set(customerListFilterValues(initialQuery));
    const initial: CustomerListRequest = { query: initialQuery, debounce: false, force: false };

    this.listRequests
      .pipe(
        startWith(initial),
        switchMap((request) =>
          request.debounce
            ? timer(CUSTOMER_SEARCH_DEBOUNCE_MS).pipe(map(() => request))
            : of(request),
        ),
        distinctUntilChanged(
          (previous, current) =>
            !current.force && sameCustomerListQuery(previous.query, current.query),
        ),
        tap(({ query }) => {
          this.lastQuery = query;
          this.currentQuery.set(query);
          this.loading.set(true);
          this.loadError.set(null);
          this.listState.save(query);
          this.syncUrl(query);
        }),
        switchMap(({ query }) => this.fetch(query)),
        takeUntilDestroyed(),
      )
      .subscribe((outcome) => this.applyOutcome(outcome));

    // Cambios de URL que no vienen de la propia página (menú, enlace con parámetros).
    this.route.queryParamMap
      .pipe(skip(1), map(customerListQueryFromParams), takeUntilDestroyed())
      .subscribe((query) => {
        if (sameCustomerListQuery(query, this.lastQuery)) {
          return;
        }
        this.filterValues.set(customerListFilterValues(query));
        this.listRequests.next({ query, debounce: false, force: false });
      });
  }

  onFiltersChange(values: FleetFilterValues): void {
    const debounce = onlySearchChanged(this.filterValues(), values);
    this.filterValues.set(values);
    this.requestPage(1, { debounce });
  }

  onFiltersCleared(): void {
    this.requestPage(1, { sortBy: '', sortDir: 'asc' });
  }

  onPageChange(event: FleetTablePageEvent): void {
    this.requestPage(event.pageIndex + 1);
  }

  onSortChange(event: FleetTableSortEvent): void {
    const sortBy = CUSTOMER_SORT_FIELDS.includes(event.sortBy as CustomerListSortBy)
      ? event.sortBy
      : '';
    this.requestPage(1, { sortBy, sortDir: event.sortDir });
  }

  retry(): void {
    this.listRequests.next({ query: this.lastQuery, debounce: false, force: true });
  }

  createCustomer(): void {
    void this.router.navigateByUrl(this.newCustomerPath);
  }

  onRowAction(event: { action: FleetTableAction<Customer>; row: Customer }): void {
    const { action, row } = event;
    switch (action.id) {
      case CUSTOMER_ROW_ACTIONS.view:
        void this.router.navigateByUrl(customerDetailPath(row.id), {
          state: customerPreviewState(row),
        });
        break;
      case CUSTOMER_ROW_ACTIONS.edit:
        void this.router.navigateByUrl(customerEditPath(row.id));
        break;
      case CUSTOMER_ROW_ACTIONS.deactivate:
      case CUSTOMER_ROW_ACTIONS.activate:
        this.actions
          .changeStatus(row)
          .subscribe((result) => this.afterRowWrite(row, result.outcome === 'updated'));
        break;
    }
  }

  private afterRowWrite(row: Customer, changed: boolean): void {
    if (!changed) {
      this.focusRow(row.id);
      return;
    }
    this.pendingFocusRowId = row.id;
    this.requestPage(this.pageIndex() + 1, { force: true });
  }

  private applyOutcome(outcome: CustomerListOutcome): void {
    if (!outcome.ok) {
      this.loadError.set(outcome.message);
      this.loading.set(false);
      return;
    }
    const page = outcome.query.page ?? 1;
    if (outcome.page.items.length === 0 && page > 1) {
      this.requestPage(page - 1, { force: true });
      return;
    }
    this.result.set(outcome.page);
    this.appliedQuery.set(outcome.query);
    this.loading.set(false);
    if (this.pendingFocusRowId) {
      const rowId = this.pendingFocusRowId;
      this.pendingFocusRowId = null;
      this.focusRow(rowId);
    }
  }

  private focusRow(rowId: string): void {
    afterNextRender(
      () => {
        if (!this.table()?.focusRowActions(rowId)) {
          this.results().nativeElement.focus();
        }
      },
      { injector: this.injector },
    );
  }

  private requestPage(
    page: number,
    options: {
      debounce?: boolean;
      force?: boolean;
      sortBy?: string;
      sortDir?: ListSortDir;
    } = {},
  ): void {
    this.listRequests.next({
      query: buildCustomerListQuery(
        this.filterValues(),
        page,
        options.sortBy ?? this.lastQuery.sortBy ?? '',
        options.sortDir ?? this.lastQuery.sortDir ?? 'asc',
      ),
      debounce: options.debounce ?? false,
      force: options.force ?? false,
    });
  }

  /** Refleja la query en la URL sin crear entradas de historial (no navega si ya coincide). */
  private syncUrl(query: CustomerListQuery): void {
    const current = customerListQueryFromParams(this.route.snapshot.queryParamMap);
    if (sameCustomerListQuery(current, query)) {
      return;
    }
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: customerListQueryToParams(query),
      replaceUrl: true,
    });
  }

  private fetch(query: CustomerListQuery): Observable<CustomerListOutcome> {
    return this.repo.list(this.auth.businessId(), query).pipe(
      map((page): CustomerListOutcome => ({ ok: true, query, page })),
      catchError((err: unknown) =>
        of<CustomerListOutcome>({
          ok: false,
          message: err instanceof Error && err.message ? err.message : CUSTOMER_LIST_LOAD_ERROR,
        }),
      ),
    );
  }
}
