/**
 * Pruebas de la tubería del listado de clientes (CUSTOMERS_SPEC.md, AC-L7–AC-L15).
 *
 * Cubren la carga inicial, el debounce de la búsqueda, el descarte de
 * respuestas obsoletas, los filtros inmediatos, la paginación base 1 con el
 * paginador en español, los estados vacío / error / sin permiso de escritura,
 * la recarga sin desmontar la tabla, las recargas tras un cambio de estado
 * (incluido volver a la página anterior si queda vacía), el enlace a la
 * página de alta y la query inicial leída de la URL.
 *
 * `CUSTOMER_REPOSITORY`, `AuthService`, `PermissionService` y
 * `CustomerActionsService` (confirmación de inactivación) se sustituyen por
 * stubs; los temporizadores son falsos para medir el debounce de 300 ms sin
 * esperas reales. La interacción se hace por DOM (input y botones del
 * paginador) y por el `selectionChange` de cada `mat-select`, para ejercitar
 * también `fleet-filters` y `fleet-table`.
 *
 * Relacionados: customers.page.ts, utils/customer-list-query.ts.
 */
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MatSelect, MatSelectChange } from '@angular/material/select';
import { By } from '@angular/platform-browser';
import { provideRouter, Router } from '@angular/router';
import { Observable, of, Subject, throwError } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import { PermissionService } from '../../core/permissions/permission.service';
import { Customer, Paginated } from '../../data-access/models';
import { CUSTOMER_REPOSITORY } from '../../data-access/tokens/repositories.tokens';
import { CUSTOMER_SEARCH_DEBOUNCE_MS } from './constants/customers-list.constants';
import { CustomerListQuery } from './models/customer-list.models';
import { CustomersPage } from './customers.page';
import { CustomerActionsService } from './services/customer-actions.service';

const BUSINESS_ID = 'biz-test';
const PAGE_SIZE = 20;

type ListFn = (businessId: string, query: CustomerListQuery) => Observable<Paginated<Customer>>;

function buildCustomers(count: number, prefix = 'Cliente'): Customer[] {
  return Array.from({ length: count }, (_, i) => ({
    id: `cust-${prefix}-${i + 1}`,
    businessId: BUSINESS_ID,
    type: 'PERSON',
    status: 'ACTIVE',
    firstName: `${prefix} ${i + 1}`,
    documentNumber: `${1000 + i}`,
    createdAt: '2026-01-01T00:00:00Z',
    updatedAt: '2026-01-01T00:00:00Z',
  }));
}

function paginate(all: Customer[], query: CustomerListQuery): Paginated<Customer> {
  const page = query.page ?? 1;
  const start = (page - 1) * PAGE_SIZE;
  return {
    items: all.slice(start, start + PAGE_SIZE),
    total: all.length,
    page,
    pageSize: PAGE_SIZE,
  };
}

describe('CustomersPage (listado)', () => {
  let fixture: ComponentFixture<CustomersPage>;
  let host: HTMLElement;
  let list: ReturnType<typeof vi.fn<ListFn>>;
  let actions: {
    changeStatus: ReturnType<typeof vi.fn>;
  };

  async function createPage(impl: ListFn, canWrite = true, url?: string): Promise<void> {
    list = vi.fn<ListFn>(impl);
    actions = { changeStatus: vi.fn() };
    await TestBed.configureTestingModule({
      imports: [CustomersPage],
      providers: [
        provideRouter([]),
        { provide: CUSTOMER_REPOSITORY, useValue: { list } },
        { provide: AuthService, useValue: { businessId: () => BUSINESS_ID } },
        { provide: PermissionService, useValue: { can: () => canWrite } },
        { provide: CustomerActionsService, useValue: actions },
      ],
    }).compileComponents();
    if (url) {
      await TestBed.inject(Router).navigateByUrl(url);
    }
    fixture = TestBed.createComponent(CustomersPage);
    host = fixture.nativeElement as HTMLElement;
    fixture.detectChanges();
  }

  const searchInput = () => host.querySelector<HTMLInputElement>('input.filter-input')!;
  const selects = () =>
    fixture.debugElement
      .queryAll(By.directive(MatSelect))
      .map((debug) => debug.componentInstance as MatSelect);
  const rows = () => host.querySelectorAll('tr.mat-mdc-row');
  const results = () => host.querySelector<HTMLElement>('.customers-results')!;
  /** Texto visible del botón sin las ligaduras de `mat-icon` (decorativas). */
  const buttonText = (button: HTMLElement) => {
    const clone = button.cloneNode(true) as HTMLElement;
    clone.querySelectorAll('mat-icon').forEach((icon) => icon.remove());
    return clone.textContent?.trim();
  };
  const buttonByText = (text: string) =>
    [...host.querySelectorAll<HTMLButtonElement>('button')].find((b) => buttonText(b) === text);

  function type(text: string): void {
    const input = searchInput();
    input.value = text;
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();
  }

  /** Selección como la emitiría el usuario al elegir una `mat-option`. */
  function select(index: number, value: string): void {
    const matSelect = selects()[index];
    matSelect.selectionChange.emit(new MatSelectChange(matSelect, value));
    fixture.detectChanges();
  }

  function advance(ms: number): void {
    vi.advanceTimersByTime(ms);
    fixture.detectChanges();
  }

  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('AC-L7: la carga inicial hace 1 llamada con page 1', async () => {
    await createPage((_b, q) => of(paginate(buildCustomers(2), q)));

    expect(list).toHaveBeenCalledTimes(1);
    expect(list).toHaveBeenCalledWith(BUSINESS_ID, { page: 1 });
    expect(rows().length).toBe(2);
  });

  it('AC-L8: escribir "juan" con 50 ms entre teclas hace 1 llamada 300 ms después', async () => {
    await createPage((_b, q) => of(paginate(buildCustomers(2), q)));

    for (const partial of ['j', 'ju', 'jua', 'juan']) {
      type(partial);
      advance(50);
    }
    expect(list).toHaveBeenCalledTimes(1);

    advance(CUSTOMER_SEARCH_DEBOUNCE_MS - 51);
    expect(list).toHaveBeenCalledTimes(1);

    advance(1);
    expect(list).toHaveBeenCalledTimes(2);
    expect(list).toHaveBeenLastCalledWith(BUSINESS_ID, { page: 1, search: 'juan' });
  });

  it('búsqueda con solo espacios: trim → misma query, sin llamada nueva', async () => {
    await createPage((_b, q) => of(paginate(buildCustomers(2), q)));

    type('   ');
    advance(CUSTOMER_SEARCH_DEBOUNCE_MS);

    expect(list).toHaveBeenCalledTimes(1);
  });

  it('AC-L9: la respuesta obsoleta de "a" se descarta y queda la de "ab"', async () => {
    const slowA = new Subject<Paginated<Customer>>();
    await createPage((_b, q) => {
      if (q.search === 'a') {
        return slowA;
      }
      if (q.search === 'ab') {
        return of(paginate(buildCustomers(1, 'AB'), q));
      }
      return of(paginate(buildCustomers(2), q));
    });

    type('a');
    advance(CUSTOMER_SEARCH_DEBOUNCE_MS);
    type('ab');
    advance(CUSTOMER_SEARCH_DEBOUNCE_MS);
    slowA.next(paginate(buildCustomers(3, 'A'), { page: 1 }));
    fixture.detectChanges();

    expect(slowA.observed).toBe(false);
    expect(rows().length).toBe(1);
    expect(rows()[0].textContent).toContain('AB 1');
  });

  it('AC-L10: cambiar Tipo a Empresa consulta al instante con page 1', async () => {
    await createPage((_b, q) => of(paginate(buildCustomers(2), q)));

    select(0, 'COMPANY');

    expect(list).toHaveBeenCalledTimes(2);
    expect(list).toHaveBeenLastCalledWith(BUSINESS_ID, { page: 1, type: 'COMPANY' });
  });

  it('"Limpiar filtros" consulta al instante y cancela un debounce pendiente', async () => {
    await createPage((_b, q) => of(paginate(buildCustomers(2), q)));
    type('juan');
    advance(CUSTOMER_SEARCH_DEBOUNCE_MS);
    expect(list).toHaveBeenCalledTimes(2);

    type('juana');
    buttonByText('Limpiar filtros')!.click();
    fixture.detectChanges();

    expect(list).toHaveBeenCalledTimes(3);
    expect(list).toHaveBeenLastCalledWith(BUSINESS_ID, { page: 1 });
    advance(CUSTOMER_SEARCH_DEBOUNCE_MS);
    expect(list).toHaveBeenCalledTimes(3);
  });

  it('AC-L11: con 25 clientes, "Página siguiente" pide page 2 y muestra 5 filas, "21 – 25 de 25"', async () => {
    const all = buildCustomers(25);
    await createPage((_b, q) => of(paginate(all, q)));

    expect(host.querySelector('mat-paginator')).not.toBeNull();
    expect(host.querySelector('.mat-mdc-paginator-page-size')).toBeNull();
    expect(host.querySelector('.mat-mdc-paginator-range-label')!.textContent!.trim()).toBe(
      '1 – 20 de 25',
    );

    host.querySelector<HTMLButtonElement>('.mat-mdc-paginator-navigation-next')!.click();
    fixture.detectChanges();

    expect(list).toHaveBeenLastCalledWith(BUSINESS_ID, { page: 2 });
    expect(rows().length).toBe(5);
    expect(host.querySelector('.mat-mdc-paginator-range-label')!.textContent!.trim()).toBe(
      '21 – 25 de 25',
    );
  });

  it('cambiar un filtro desde la página 2 vuelve a la página 1', async () => {
    const all = buildCustomers(25);
    await createPage((_b, q) => of(paginate(all, q)));
    host.querySelector<HTMLButtonElement>('.mat-mdc-paginator-navigation-next')!.click();
    fixture.detectChanges();

    select(1, 'ACTIVE');

    expect(list).toHaveBeenLastCalledWith(BUSINESS_ID, { page: 1, status: 'ACTIVE' });
  });

  it('ordenar por cabecera desde la página 2 vuelve a la página 1', async () => {
    const all = buildCustomers(25);
    await createPage((_b, q) => of(paginate(all, q)));
    host.querySelector<HTMLButtonElement>('.mat-mdc-paginator-navigation-next')!.click();
    fixture.detectChanges();

    [...host.querySelectorAll<HTMLButtonElement>('th .col-sort')]
      .find((button) => button.textContent?.includes('Nombre'))!
      .click();
    fixture.detectChanges();

    expect(list).toHaveBeenLastCalledWith(BUSINESS_ID, { page: 1, sortBy: 'name' });
  });

  it('recarga: tabla y paginador siguen montados con aria-busy; skeleton solo en la primera carga', async () => {
    const all = buildCustomers(25);
    let pending: Subject<Paginated<Customer>> | null = new Subject<Paginated<Customer>>();
    await createPage((_b, q) => (pending ? pending : of(paginate(all, q))));

    expect(host.querySelector('fleet-skeleton')).not.toBeNull();
    expect(results().getAttribute('aria-busy')).toBe('true');
    pending.next(paginate(all, { page: 1 }));
    fixture.detectChanges();
    expect(host.querySelector('fleet-skeleton')).toBeNull();
    expect(results().getAttribute('aria-busy')).toBe('false');

    pending = new Subject<Paginated<Customer>>();
    const next = host.querySelector<HTMLButtonElement>('.mat-mdc-paginator-navigation-next')!;
    next.click();
    fixture.detectChanges();

    expect(host.querySelector('fleet-skeleton')).toBeNull();
    expect(host.querySelector('mat-paginator')).not.toBeNull();
    expect(host.querySelector('.mat-mdc-paginator-navigation-next')).toBe(next);
    expect(rows().length).toBe(20);
    expect(results().getAttribute('aria-busy')).toBe('true');
    expect(host.querySelector('mat-progress-bar')).not.toBeNull();

    pending.next(paginate(all, { page: 2 }));
    fixture.detectChanges();
    expect(rows().length).toBe(5);
    expect(results().getAttribute('aria-busy')).toBe('false');
    expect(host.querySelector('mat-progress-bar')).toBeNull();
  });

  it('AC-L13: con 20 clientes o menos no se renderiza mat-paginator', async () => {
    await createPage((_b, q) => of(paginate(buildCustomers(20), q)));

    expect(rows().length).toBe(20);
    expect(host.querySelector('mat-paginator')).toBeNull();
  });

  it('AC-L14: vacío sin filtros muestra "Sin clientes" con CTA "Nuevo cliente"', async () => {
    await createPage((_b, q) => of(paginate([], q)));

    const empty = host.querySelector('fleet-empty-state')!;
    expect(empty.textContent).toContain('Sin clientes');
    expect(empty.textContent).toContain(
      'Aún no hay clientes. Crea el primero para empezar la hoja de vida vehicular.',
    );
    expect(empty.querySelector('button')?.textContent?.trim()).toBe('Nuevo cliente');
  });

  it('AC-L14: con búsqueda "zzz" muestra "Sin resultados", sin CTA y con "Limpiar filtros"', async () => {
    await createPage((_b, q) => of(paginate(q.search ? [] : buildCustomers(2), q)));

    type('zzz');
    advance(CUSTOMER_SEARCH_DEBOUNCE_MS);

    const empty = host.querySelector('fleet-empty-state')!;
    expect(empty.textContent).toContain('Sin resultados');
    expect(empty.textContent).toContain(
      'Ningún cliente coincide con los filtros. Ajusta la búsqueda o limpia los filtros.',
    );
    expect(empty.querySelector('button')).toBeNull();
    expect(buttonByText('Limpiar filtros')).toBeDefined();
  });

  it('AC-L15: error → alerta con "Reintentar"; reintentar hace exactamente 1 llamada con la misma query', async () => {
    let fail = true;
    await createPage((_b, q) =>
      fail
        ? throwError(() => new Error('Servicio no disponible'))
        : of(paginate(buildCustomers(2), q)),
    );

    const alert = host.querySelector('[role="alert"]')!;
    expect(alert.textContent).toContain('No se pudo cargar');
    expect(alert.textContent).toContain('Servicio no disponible');
    expect(list).toHaveBeenCalledTimes(1);

    fail = false;
    buttonByText('Reintentar')!.click();
    fixture.detectChanges();

    expect(list).toHaveBeenCalledTimes(2);
    expect(list.mock.calls[1]).toEqual(list.mock.calls[0]);
    expect(host.querySelector('[role="alert"]')).toBeNull();
    expect(rows().length).toBe(2);
  });

  it('error sin mensaje usa el texto por defecto de la spec', async () => {
    await createPage(() => throwError(() => new Error('')));

    expect(host.querySelector('[role="alert"]')!.textContent).toContain(
      'No se pudieron cargar los clientes.',
    );
  });

  it('sin permiso de escritura: sin CTA en el header ni en el vacío', async () => {
    await createPage((_b, q) => of(paginate([], q)), false);

    expect(buttonByText('Nuevo cliente')).toBeUndefined();
    expect(host.querySelector('fleet-empty-state button')).toBeNull();
  });

  it('D11: "Inactivo" usa tone-muted y "Activo" tone-ok', async () => {
    const [active, inactive] = buildCustomers(2);
    inactive.status = 'INACTIVE';
    await createPage((_b, q) => of(paginate([active, inactive], q)));

    const chips = [...host.querySelectorAll('.fleet-chip')].filter((c) =>
      ['Activo', 'Inactivo'].includes(c.textContent!.trim()),
    );
    expect(chips.map((c) => [c.textContent!.trim(), c.classList.contains('tone-muted')])).toEqual([
      ['Activo', false],
      ['Inactivo', true],
    ]);
    expect(chips[0].classList.contains('tone-ok')).toBe(true);
  });

  it('alta: "Nuevo cliente" enlaza a la página de alta', async () => {
    await createPage((_b, q) => of(paginate(buildCustomers(2), q)));

    const cta = [...host.querySelectorAll<HTMLAnchorElement>('fleet-page-header a')].find(
      (a) => buttonText(a) === 'Nuevo cliente',
    )!;
    expect(cta.getAttribute('href')).toBe('/app/customers/new');
  });

  it('AU-N2: la query inicial sale de los query params de la URL', async () => {
    await createPage(
      (_b, q) => of(paginate(buildCustomers(25), q)),
      true,
      '/?q=juan&status=ACTIVE&page=2',
    );

    expect(list).toHaveBeenCalledWith(BUSINESS_ID, { page: 2, search: 'juan', status: 'ACTIVE' });
    expect(searchInput().value).toBe('juan');
  });

  it('n.º 22 A: el nombre enlaza al detalle del cliente', async () => {
    await createPage((_b, q) => of(paginate(buildCustomers(1), q)));

    const link = host.querySelector<HTMLAnchorElement>('tr.mat-mdc-row a.cell-link')!;
    expect(link.textContent!.trim()).toBe('Cliente 1');
    expect(link.getAttribute('href')).toBe('/app/customers/cust-Cliente-1');
  });

  it('DC-10: inactivar desde la fila recarga la página actual', async () => {
    const all = buildCustomers(25);
    await createPage((_b, q) => of(paginate(all, q)));
    host.querySelector<HTMLButtonElement>('.mat-mdc-paginator-navigation-next')!.click();
    fixture.detectChanges();
    const row = all[20];
    actions.changeStatus.mockReturnValue(
      of({ outcome: 'updated', customer: { ...row, status: 'INACTIVE' } }),
    );

    fixture.componentInstance.onRowAction({
      action: { id: 'deactivate', label: 'Inactivar' },
      row,
    });
    fixture.detectChanges();

    expect(actions.changeStatus).toHaveBeenCalledWith(row);
    expect(list).toHaveBeenCalledTimes(3);
    expect(list).toHaveBeenLastCalledWith(BUSINESS_ID, { page: 2 });
  });

  it('si la página queda vacía tras un cambio, carga la anterior', async () => {
    let all = buildCustomers(21);
    await createPage((_b, q) => of(paginate(all, q)));
    host.querySelector<HTMLButtonElement>('.mat-mdc-paginator-navigation-next')!.click();
    fixture.detectChanges();
    const row = all[20];
    actions.changeStatus.mockImplementation(() => {
      all = all.slice(0, 20);
      return of({ outcome: 'updated', customer: row });
    });

    fixture.componentInstance.onRowAction({
      action: { id: 'deactivate', label: 'Inactivar' },
      row,
    });
    fixture.detectChanges();

    expect(list).toHaveBeenLastCalledWith(BUSINESS_ID, { page: 1 });
    expect(rows().length).toBe(20);
  });

  it('acción cancelada: no recarga', async () => {
    const all = buildCustomers(2);
    await createPage((_b, q) => of(paginate(all, q)));
    actions.changeStatus.mockReturnValue(of({ outcome: 'cancelled' }));

    fixture.componentInstance.onRowAction({
      action: { id: 'deactivate', label: 'Inactivar' },
      row: all[0],
    });
    fixture.detectChanges();

    expect(list).toHaveBeenCalledTimes(1);
  });
});
