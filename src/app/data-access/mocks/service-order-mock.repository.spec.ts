/**
 * Mock de órdenes: búsqueda por placa y número, ordenación y luego página.
 */
import { firstValueFrom } from 'rxjs';
import { ServiceOrderMockRepository } from './service-order-mock.repository';

const BUSINESS_ID = 'biz-001';

describe('ServiceOrderMockRepository (listado)', () => {
  let repo: ServiceOrderMockRepository;

  beforeEach(() => {
    vi.useFakeTimers();
    repo = new ServiceOrderMockRepository();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  async function list(query?: Parameters<ServiceOrderMockRepository['list']>[1]) {
    const page = firstValueFrom(repo.list(BUSINESS_ID, query));
    await vi.runAllTimersAsync();
    return page;
  }

  it('encuentra la orden semilla por placa ABC123', async () => {
    const page = await list({ search: 'ABC123', pageSize: 100 });
    expect(page.items.some((o) => o.id === 'ord-001')).toBe(true);
  });

  it('filtra por estado y pagina después de ordenar', async () => {
    const page = await list({
      status: 'OPEN',
      sortBy: 'orderNumber',
      sortDir: 'asc',
      page: 1,
      pageSize: 10,
    });
    expect(page.items.every((o) => o.status === 'OPEN')).toBe(true);
    expect(page.items.length).toBeLessThanOrEqual(10);
    const numbers = page.items.map((o) => o.orderNumber);
    expect([...numbers].sort((a, b) => a.localeCompare(b, 'es', { numeric: true }))).toEqual(
      numbers,
    );
  });

  it('listActivity incluye creación de ord-001', async () => {
    const logs = firstValueFrom(repo.listActivity(BUSINESS_ID, 'ord-001'));
    await vi.runAllTimersAsync();
    expect((await logs).some((l) => l.action === 'SERVICE_ORDER_CREATED')).toBe(true);
  });

  it('rechaza una transición inválida', async () => {
    await expect(firstValueFrom(repo.changeStatus(BUSINESS_ID, 'ord-001', 'OPEN'))).rejects.toThrow(
      /Transición inválida/,
    );
  });
});
