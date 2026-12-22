/**
 * Listado de flotas: paginación, filtros, orden, carreras y navegación al detalle.
 */
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MatSelect, MatSelectChange } from '@angular/material/select';
import { By } from '@angular/platform-browser';
import { ActivatedRoute, convertToParamMap, provideRouter, Router } from '@angular/router';
import { Observable, of, Subject, throwError } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import { fleetDetailPath, fleetEditPath } from '../../core/navigation/routes';
import { PermissionService } from '../../core/permissions/permission.service';
import { Fleet, Paginated } from '../../data-access/models';
import {
  CUSTOMER_REPOSITORY,
  FLEET_REPOSITORY,
} from '../../data-access/tokens/repositories.tokens';
import { FleetTableComponent } from '../../shared/table/fleet-table';
import {
  FLEET_LIST_DEFAULT_PAGE_SIZE,
  FLEET_SEARCH_DEBOUNCE_MS,
} from './constants/fleets-list.constants';
import { FleetListQuery } from './models/fleet-list.models';
import { FleetListStateService } from './services/fleet-list-state.service';
import { FleetsPage } from './fleets.page';

const BUSINESS_ID = 'biz-test';

function fleet(index: number, extras: Partial<Fleet> = {}): Fleet {
  return {
    id: `f-${index}`,
    businessId: BUSINESS_ID,
    customerId: 'co-1',
    name: extras.name ?? `Flota ${String(index).padStart(3, '0')}`,
    status: extras.status ?? 'ACTIVE',
    customerName: extras.customerName ?? 'Transportes Andinos',
    vehicleCount: extras.vehicleCount ?? 0,
    createdAt: '2026-01-01T00:00:00Z',
    updatedAt: '2026-01-01T00:00:00Z',
    ...extras,
  };
}

function buildFleets(count: number, prefix = 'Flota'): Fleet[] {
  return Array.from({ length: count }, (_, i) =>
    fleet(i + 1, {
      name: `${prefix} ${String(i + 1).padStart(3, '0')}`,
      status: i % 10 === 0 ? 'INACTIVE' : 'ACTIVE',
      vehicleCount: i === 0 ? 4 : 0,
    }),
  );
}

function paginate(all: Fleet[], query: FleetListQuery): Paginated<Fleet> {
  let items = [...all];
  if (query.search) {
    const needle = query.search.toLowerCase();
    items = items.filter(
      (item) =>
        item.name.toLowerCase().includes(needle) ||
        (item.customerName ?? '').toLowerCase().includes(needle),
    );
  }
  if (query.customerId) {
    items = items.filter((item) => item.customerId === query.customerId);
  }
  if (query.status) {
    items = items.filter((item) => item.status === query.status);
  }
  const sortBy = query.sortBy ?? 'name';
  items.sort((a, b) => {
    if (sortBy === 'vehicleCount') {
      return (a.vehicleCount ?? 0) - (b.vehicleCount ?? 0);
    }
    const left =
      sortBy === 'customerName' ? (a.customerName ?? '') : sortBy === 'status' ? a.status : a.name;
    const right =
      sortBy === 'customerName' ? (b.customerName ?? '') : sortBy === 'status' ? b.status : b.name;
    return left.localeCompare(right, 'es');
  });
  if (query.sortDir === 'desc') {
    items.reverse();
  }
  const pageSize = query.pageSize ?? FLEET_LIST_DEFAULT_PAGE_SIZE;
  const page = query.page ?? 1;
  const start = (page - 1) * pageSize;
  return { items: items.slice(start, start + pageSize), total: items.length, page, pageSize };
}

describe('FleetsPage', () => {
  let fixture: ComponentFixture<FleetsPage>;
  let host: HTMLElement;
  let list: ReturnType<
    typeof vi.fn<(b: string, q?: FleetListQuery) => Observable<Paginated<Fleet>>>
  >;
  let navigateByUrl: ReturnType<typeof vi.spyOn>;

  async function setup(
    impl: (b: string, q: FleetListQuery) => Observable<Paginated<Fleet>>,
    canWrite = true,
    url?: string,
  ): Promise<void> {
    list = vi.fn((b, q = {}) => impl(b, q));
    const query = convertToParamMap(
      Object.fromEntries(new URLSearchParams(url?.split('?')[1] ?? '')),
    );
    await TestBed.configureTestingModule({
      imports: [FleetsPage],
      providers: [
        provideRouter([]),
        { provide: FLEET_REPOSITORY, useValue: { list } },
        {
          provide: CUSTOMER_REPOSITORY,
          useValue: {
            list: () => of({ items: [], total: 0, page: 1, pageSize: 100 }),
          },
        },
        { provide: AuthService, useValue: { businessId: () => BUSINESS_ID } },
        { provide: PermissionService, useValue: { can: () => canWrite } },
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { queryParamMap: query }, queryParamMap: of(query) },
        },
      ],
    }).compileComponents();
    navigateByUrl = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
    fixture = TestBed.createComponent(FleetsPage);
    host = fixture.nativeElement as HTMLElement;
    fixture.detectChanges();
  }

  const rows = () => host.querySelectorAll('tr.mat-mdc-row');
  const searchInput = () => host.querySelector<HTMLInputElement>('input.filter-input')!;
  const buttonText = (button: HTMLElement) => {
    const clone = button.cloneNode(true) as HTMLElement;
    clone.querySelectorAll('mat-icon').forEach((icon) => icon.remove());
    return clone.textContent?.trim();
  };
  const buttonByText = (text: string) =>
    [...host.querySelectorAll<HTMLButtonElement>('button')].find((b) => buttonText(b) === text);
  const overlayButton = (text: string) =>
    [...document.querySelectorAll<HTMLButtonElement>('button')].find((b) => buttonText(b) === text);
  const openRowMenu = (index = 0): void => {
    host.querySelectorAll<HTMLButtonElement>('[data-row-actions]')[index].click();
    fixture.detectChanges();
  };

  function type(text: string): void {
    const input = searchInput();
    input.value = text;
    input.dispatchEvent(new Event('input'));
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

  it('primera página: 25 filas, rango y total; sin detalle embebido', async () => {
    const all = buildFleets(80);
    await setup((_b, q) => of(paginate(all, q)));

    expect(list).toHaveBeenCalledWith(BUSINESS_ID, { page: 1, pageSize: 25 });
    expect(rows().length).toBe(25);
    expect(host.querySelector('.mat-mdc-paginator-range-label')?.textContent?.trim()).toBe(
      '1 – 25 de 80',
    );
    expect(host.querySelector('.fleet-summary')).toBeNull();
    expect(host.querySelector('#fleet-assign-vehicle')).toBeNull();
    expect(host.querySelector('#fleet-customer')).toBeNull();
    expect(host.querySelector('a.cell-link')).not.toBeNull();
  });

  it('última página muestra el resto y deshabilita Siguiente', async () => {
    const all = buildFleets(80);
    await setup((_b, q) => of(paginate(all, q)));
    const next = () => host.querySelector<HTMLButtonElement>('.mat-mdc-paginator-navigation-next')!;
    next().click();
    fixture.detectChanges();
    next().click();
    fixture.detectChanges();
    next().click();
    fixture.detectChanges();

    expect(list).toHaveBeenLastCalledWith(BUSINESS_ID, { page: 4, pageSize: 25 });
    expect(rows().length).toBe(5);
    expect(next().disabled || next().getAttribute('aria-disabled') === 'true').toBe(true);
  });

  it('cambiar el tamaño vuelve a la página 1', async () => {
    const all = buildFleets(80);
    await setup((_b, q) => of(paginate(all, q)));
    host.querySelector<HTMLButtonElement>('.mat-mdc-paginator-navigation-next')!.click();
    fixture.detectChanges();

    fixture.debugElement
      .query(By.directive(FleetTableComponent))
      .componentInstance.pageChange.emit({
        pageIndex: 1,
        pageSize: 10,
      });
    fixture.detectChanges();

    expect(list.mock.calls.at(-1)?.[1]).toEqual({ page: 1, pageSize: 10 });
    expect(rows().length).toBe(10);
  });

  it('la búsqueda recorre el conjunto y puede dejar varias páginas', async () => {
    const all = buildFleets(40, 'Norte');
    await setup((_b, q) => of(paginate(all, q)));
    type('Norte');
    advance(FLEET_SEARCH_DEBOUNCE_MS);

    expect(list.mock.calls.at(-1)?.[1]).toEqual({ page: 1, pageSize: 25, search: 'Norte' });
    host.querySelector<HTMLButtonElement>('.mat-mdc-paginator-navigation-next')!.click();
    fixture.detectChanges();
    expect(list.mock.calls.at(-1)?.[1]).toEqual({ page: 2, pageSize: 25, search: 'Norte' });
    expect(rows().length).toBe(15);
  });

  it('filtro de cliente vuelve a la página 1', async () => {
    const all = [
      ...buildFleets(30).map((item) => ({ ...item, customerId: 'co-1' })),
      fleet(99, { customerId: 'co-2', name: 'Flota Cliente B', customerName: 'Cliente B' }),
    ];
    await setup((_b, q) => of(paginate(all, q)));
    host.querySelector<HTMLButtonElement>('.mat-mdc-paginator-navigation-next')!.click();
    fixture.detectChanges();

    const matSelect = fixture.debugElement
      .queryAll(By.directive(MatSelect))
      .map((debug) => debug.componentInstance as MatSelect)[0];
    matSelect.selectionChange.emit(new MatSelectChange(matSelect, 'co-2'));
    fixture.detectChanges();

    expect(list.mock.calls.at(-1)?.[1]).toEqual({ page: 1, pageSize: 25, customerId: 'co-2' });
    expect(rows().length).toBe(1);
  });

  it('filtro de estado con paginación vuelve a la página 1', async () => {
    const all = buildFleets(80);
    await setup((_b, q) => of(paginate(all, q)));
    host.querySelector<HTMLButtonElement>('.mat-mdc-paginator-navigation-next')!.click();
    fixture.detectChanges();

    const matSelect = fixture.debugElement
      .queryAll(By.directive(MatSelect))
      .map((debug) => debug.componentInstance as MatSelect)[1];
    matSelect.selectionChange.emit(new MatSelectChange(matSelect, 'INACTIVE'));
    fixture.detectChanges();

    expect(list.mock.calls.at(-1)?.[1]).toEqual({ page: 1, pageSize: 25, status: 'INACTIVE' });
  });

  it('ordenar por cabecera consulta el conjunto y vuelve a la página 1', async () => {
    const all = buildFleets(12);
    await setup((_b, q) => of(paginate(all, q)));
    const nameHeader = [...host.querySelectorAll<HTMLButtonElement>('th .col-sort')].find((b) =>
      b.textContent?.includes('Flota'),
    )!;
    nameHeader.click();
    fixture.detectChanges();

    expect(list.mock.calls.at(-1)?.[1]).toEqual({ page: 1, pageSize: 25, sortDir: 'desc' });
    expect(rows()[0].textContent).toContain('Flota 012');
  });

  it('ordenar desde la página 2 vuelve a la página 1', async () => {
    const all = buildFleets(80);
    await setup((_b, q) => of(paginate(all, q)));
    host.querySelector<HTMLButtonElement>('.mat-mdc-paginator-navigation-next')!.click();
    fixture.detectChanges();
    [...host.querySelectorAll<HTMLButtonElement>('th .col-sort')]
      .find((b) => b.textContent?.includes('Vehículos'))!
      .click();
    fixture.detectChanges();

    expect(list.mock.calls.at(-1)?.[1]).toEqual({
      page: 1,
      pageSize: 25,
      sortBy: 'vehicleCount',
    });
  });

  it('si la URL pide una página fuera de rango, baja hasta una página con datos', async () => {
    const all = buildFleets(30);
    await setup((_b, q) => of(paginate(all, q)), true, '/?page=5');
    await Promise.resolve();
    fixture.detectChanges();
    const pages = list.mock.calls.map((call) => call[1]?.page);
    expect(pages[0]).toBe(5);
    expect(pages.at(-1)).toBe(2);
    expect(rows().length).toBe(5);
  });

  it('estado sin resultados', async () => {
    await setup((_b, q) => of(paginate([], q)));
    expect(host.textContent).toContain('Sin flotas');
    expect(host.querySelector('mat-paginator')).toBeNull();
  });

  it('error de consulta y reintento', async () => {
    let fail = true;
    await setup(() =>
      fail
        ? throwError(() => new Error('Caída del listado'))
        : of(paginate(buildFleets(1), { page: 1 })),
    );
    expect(host.textContent).toContain('Caída del listado');
    fail = false;
    buttonByText('Reintentar')!.click();
    fixture.detectChanges();
    expect(rows().length).toBe(1);
  });

  it('Ver detalle y el clic de fila navegan; conservan la consulta', async () => {
    const all = buildFleets(40, 'Norte');
    await setup((_b, q) => of(paginate(all, q)));
    type('Norte');
    advance(FLEET_SEARCH_DEBOUNCE_MS);
    host.querySelector<HTMLButtonElement>('.mat-mdc-paginator-navigation-next')!.click();
    fixture.detectChanges();
    openRowMenu();
    overlayButton('Ver detalle')!.click();
    fixture.detectChanges();

    expect(navigateByUrl).toHaveBeenCalledWith(fleetDetailPath('f-26'), {
      state: { fleetPreview: { id: 'f-26', title: expect.any(String) } },
    });
    expect(host.querySelector('.fleet-summary')).toBeNull();
    expect(TestBed.inject(FleetListStateService).query).toMatchObject({
      page: 2,
      search: 'Norte',
    });
  });

  it('Editar navega a la página de edición', async () => {
    await setup((_b, q) => of(paginate(buildFleets(1), q)));
    openRowMenu();
    overlayButton('Editar')!.click();
    fixture.detectChanges();
    expect(navigateByUrl).toHaveBeenCalledWith(fleetEditPath('f-1'));
  });

  it('descarta la respuesta lenta de una búsqueda anterior', async () => {
    const slow = new Subject<Paginated<Fleet>>();
    await setup((_b, q) => {
      if (q.search === 'a') {
        return slow;
      }
      if (q.search === 'ab') {
        return of(paginate([fleet(1, { name: 'abierta' })], q));
      }
      return of(paginate(buildFleets(2), q));
    });
    type('a');
    advance(FLEET_SEARCH_DEBOUNCE_MS);
    type('ab');
    advance(FLEET_SEARCH_DEBOUNCE_MS);
    slow.next(paginate(buildFleets(8, 'A'), { page: 1, pageSize: 25 }));
    fixture.detectChanges();

    expect(slow.observed).toBe(false);
    expect(host.textContent).toContain('abierta');
    expect(host.textContent).not.toContain('A 008');
  });

  it('sin permiso no hay CTA ni Editar', async () => {
    await setup((_b, q) => of(paginate(buildFleets(1), q)), false);
    expect(host.querySelector('a[href]')?.textContent).not.toContain('Nueva flota');
    expect(buttonByText('Editar')).toBeUndefined();
    expect(buttonByText('Ver detalle')).toBeTruthy();
    expect(host.querySelector('a.cell-link')).not.toBeNull();
  });
});
