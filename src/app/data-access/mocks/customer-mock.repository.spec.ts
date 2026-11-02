/**
 * Búsqueda del mock de clientes (AU-L5).
 *
 * Comprueba que `search` indexa razón social, nombre comercial, documento,
 * NIT, correo y teléfono sobre los registros semilla, y que una consulta
 * vacía o sin coincidencias no rompe el listado.
 *
 * Relacionados: customer-search.ts, customer-mock.repository.ts.
 */
import { firstValueFrom } from 'rxjs';
import { customerDisplayName } from '../models';
import { CustomerMockRepository } from './customer-mock.repository';

const BUSINESS_ID = 'biz-001';

describe('CustomerMockRepository (búsqueda)', () => {
  let repo: CustomerMockRepository;

  beforeEach(() => {
    vi.useFakeTimers();
    repo = new CustomerMockRepository();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  async function search(q?: string) {
    const page = firstValueFrom(repo.list(BUSINESS_ID, q ? { search: q } : {}));
    await vi.runAllTimersAsync();
    return page;
  }

  it('AC-AU-L5: "Transportes" encuentra cust-002 por razón social', async () => {
    const page = await search('Transportes');
    expect(page.items.map((c) => c.id)).toEqual(['cust-002']);
  });

  it('"ABC" sigue encontrando la misma empresa (nombre comercial)', async () => {
    const page = await search('ABC');
    expect(page.items.map((c) => c.id)).toEqual(['cust-002']);
  });

  it('la búsqueda por NIT sigue funcionando', async () => {
    const page = await search('800999888');
    expect(page.items.map((c) => c.id)).toEqual(['cust-002']);
  });

  it('ordena el conjunto y luego pagina', async () => {
    const page = firstValueFrom(
      repo.list(BUSINESS_ID, { sortBy: 'name', sortDir: 'asc', page: 1, pageSize: 20 }),
    );
    await vi.runAllTimersAsync();
    const names = (await page).items.map(customerDisplayName);
    expect([...names].sort((a, b) => a.localeCompare(b, 'es'))).toEqual(names);
  });

  it('la búsqueda por correo sigue funcionando', async () => {
    const page = await search('juan@example.com');
    expect(page.items.map((c) => c.id)).toEqual(['cust-001']);
  });

  it('el teléfono está en el alcance de búsqueda del mock', async () => {
    const page = await search('3001112233');
    expect(page.items.map((c) => c.id)).toEqual(['cust-001']);
  });

  it('sin `search` devuelve el listado del negocio', async () => {
    const page = await search();
    expect(page.total).toBeGreaterThanOrEqual(2);
    expect(page.items.map((c) => c.id)).toEqual(expect.arrayContaining(['cust-001', 'cust-002']));
  });

  it('sin coincidencias devuelve vacío sin error', async () => {
    const page = await search('zzz-sin-coincidencia');
    expect(page.items).toEqual([]);
    expect(page.total).toBe(0);
  });
});
