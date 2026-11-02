/**
 * Listado de órdenes: paginación en el repositorio, búsqueda, filtro de estado y detalle.
 */
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MatSelect, MatSelectChange } from '@angular/material/select';
import { By } from '@angular/platform-browser';
import { ActivatedRoute, convertToParamMap, provideRouter, Router } from '@angular/router';
import { Observable, of, Subject, throwError } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import { PermissionService } from '../../core/permissions/permission.service';
import { Paginated, ServiceOrder } from '../../data-access/models';
import { SERVICE_ORDER_REPOSITORY } from '../../data-access/tokens/repositories.tokens';
import {
  ORDER_LIST_DEFAULT_PAGE_SIZE,
  ORDER_SEARCH_DEBOUNCE_MS,
} from './constants/orders-list.constants';
import { ServiceOrderListQuery } from './models/order-list.models';
import { OrdersPage } from './orders.page';

const BUSINESS_ID = 'biz-test';

function order(index: number, extras: Partial<ServiceOrder> = {}): ServiceOrder {
  return {
    id: `o-${index}`,
    businessId: BUSINESS_ID,
    orderNumber: String(100 + index).padStart(6, '0'),
    customerId: 'c-1',
    vehicleId: 'v-1',
    status: extras.status ?? 'OPEN',
    openedAt: '2026-03-01T15:00:00Z',
    mileage: 12000,
    items: extras.items ?? [
      {
        id: `i-${index}`,
        serviceTypeId: 'st-oil',
        serviceTypeCode: 'CAMBIO_ACEITE',
        serviceTypeName: 'Cambio de aceite',
        productUsages: [],
      },
    ],
    vehiclePlate: extras.vehiclePlate ?? 'ABC123',
    vehicleLabel: extras.vehicleLabel ?? 'ABC123 · Toyota Corolla',
    technicianName: 'Carlos Pérez',
    createdAt: '2026-03-01T15:00:00Z',
    updatedAt: '2026-03-01T15:00:00Z',
    ...extras,
  };
}

function paginate(all: ServiceOrder[], query: ServiceOrderListQuery): Paginated<ServiceOrder> {
  let items = [...all];
  if (query.status) {
    items = items.filter((item) => item.status === query.status);
  }
  if (query.search) {
    const q = query.search.toLowerCase();
    items = items.filter(
      (item) =>
        item.orderNumber.toLowerCase().includes(q) ||
        (item.vehiclePlate ?? '').toLowerCase().includes(q),
    );
  }
  const pageSize = query.pageSize ?? ORDER_LIST_DEFAULT_PAGE_SIZE;
  const page = query.page ?? 1;
  const start = (page - 1) * pageSize;
  return { items: items.slice(start, start + pageSize), total: items.length, page, pageSize };
}

describe('OrdersPage', () => {
  let fixture: ComponentFixture<OrdersPage>;
  let host: HTMLElement;
  let list: ReturnType<
    typeof vi.fn<(b: string, q?: ServiceOrderListQuery) => Observable<Paginated<ServiceOrder>>>
  >;

  async function setup(
    impl: (b: string, q: ServiceOrderListQuery) => Observable<Paginated<ServiceOrder>>,
    canWrite = true,
    url?: string,
  ): Promise<void> {
    list = vi.fn((b, q = {}) => impl(b, q));
    const query = convertToParamMap(
      Object.fromEntries(new URLSearchParams(url?.split('?')[1] ?? '')),
    );
    await TestBed.configureTestingModule({
      imports: [OrdersPage],
      providers: [
        provideRouter([]),
        { provide: SERVICE_ORDER_REPOSITORY, useValue: { list } },
        { provide: AuthService, useValue: { businessId: () => BUSINESS_ID } },
        { provide: PermissionService, useValue: { can: () => canWrite } },
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { queryParamMap: query }, queryParamMap: of(query) },
        },
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(OrdersPage);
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

  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('el CTA enlaza al asistente y pagina 25', async () => {
    const all = Array.from({ length: 40 }, (_, i) => order(i + 1));
    await setup((_b, q) => of(paginate(all, q)));
    const link = [...host.querySelectorAll<HTMLAnchorElement>('a')].find(
      (a) => a.textContent?.includes('Nueva orden') && a.closest('fleet-page-header'),
    )!;
    expect(link.getAttribute('href')).toBe('/app/orders/new');
    expect(list).toHaveBeenCalledWith(BUSINESS_ID, { page: 1, pageSize: 25 });
    expect(rows().length).toBe(25);
    expect(host.querySelector('.filter-summary')?.textContent).toContain('1–25 de 40');
  });

  it('sin permiso no hay CTA', async () => {
    await setup((_b, q) => of(paginate([order(1)], q)), false);
    expect(host.querySelector('fleet-page-header a')).toBeNull();
  });

  it('el número enlaza al detalle y la fila no es un botón', async () => {
    await setup((_b, q) => of(paginate([order(1)], q)));
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
    const link = host.querySelector<HTMLAnchorElement>('a.cell-link')!;
    expect(link.getAttribute('href')).toBe('/app/orders/o-1');
    expect(link.textContent?.trim()).toBe('000101');
    const row = host.querySelector('tr.mat-mdc-row')!;
    expect(row.getAttribute('role')).not.toBe('button');
    row.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(navigate).toHaveBeenCalled();
  });

  it('la búsqueda espera 300 ms y consulta el repositorio', async () => {
    await setup((_b, q) => of(paginate([order(1, { vehiclePlate: 'ABC123' })], q)));
    const input = searchInput();
    input.value = 'ABC123';
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(list).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(ORDER_SEARCH_DEBOUNCE_MS);
    fixture.detectChanges();
    expect(list).toHaveBeenCalledTimes(2);
    expect(list.mock.calls.at(-1)?.[1]).toMatchObject({ search: 'ABC123', page: 1 });
  });

  it('el desplegable de estado filtra por IN_PROGRESS', async () => {
    await setup((_b, q) => of(paginate([order(1, { status: 'IN_PROGRESS' })], q)));
    const matSelect = fixture.debugElement.query(By.directive(MatSelect))
      .componentInstance as MatSelect;
    matSelect.selectionChange.emit(new MatSelectChange(matSelect, 'IN_PROGRESS'));
    fixture.detectChanges();
    expect(list.mock.calls.at(-1)?.[1]).toMatchObject({ status: 'IN_PROGRESS', page: 1 });
  });

  it('un error de consulta muestra reintentar', async () => {
    await setup(() => throwError(() => new Error('falló')));
    expect(host.textContent).toContain('falló');
    expect([...host.querySelectorAll('button')].some((b) => buttonText(b) === 'Reintentar')).toBe(
      true,
    );
  });

  it('descarta una respuesta lenta si llega otra consulta', async () => {
    const slow = new Subject<Paginated<ServiceOrder>>();
    const fast = new Subject<Paginated<ServiceOrder>>();
    let n = 0;
    await setup(() => {
      n += 1;
      return n === 1 ? slow : fast;
    });
    const matSelect = fixture.debugElement.query(By.directive(MatSelect))
      .componentInstance as MatSelect;
    matSelect.selectionChange.emit(new MatSelectChange(matSelect, 'OPEN'));
    fixture.detectChanges();
    slow.next(paginate([order(9, { orderNumber: 'SLOW' })], { page: 1, pageSize: 25 }));
    fast.next(paginate([order(1)], { page: 1, pageSize: 25, status: 'OPEN' }));
    fixture.detectChanges();
    expect(host.textContent).not.toContain('SLOW');
    expect(host.querySelector('a.cell-link')?.textContent?.trim()).toBe('000101');
  });
});
