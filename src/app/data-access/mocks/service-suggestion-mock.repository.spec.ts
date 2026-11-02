/**
 * Reglas del catálogo de sugerencias: duplicados, inactivos y resolución.
 */
import { firstValueFrom } from 'rxjs';
import { ServiceSuggestionMockRepository } from './service-suggestion-mock.repository';

const BUSINESS_ID = 'biz-001';

describe('ServiceSuggestionMockRepository', () => {
  const repo = new ServiceSuggestionMockRepository();

  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  async function settle<T>(value: Promise<T>): Promise<T> {
    let failed = false;
    let failure: unknown;
    const guarded = value.then(
      (result) => result,
      (error: unknown) => {
        failed = true;
        failure = error;
        return undefined as T;
      },
    );
    await vi.runAllTimersAsync();
    const result = await guarded;
    if (failed) {
      throw failure;
    }
    return result;
  }

  it('resuelve Corolla con la regla específica y N300 con sustitución', async () => {
    const corolla = await settle(
      firstValueFrom(
        repo.resolve(BUSINESS_ID, 'st-oil', {
          brand: 'Toyota',
          line: 'Corolla',
          year: 2020,
          engineCapacity: '1.8',
        }),
      ),
    );
    expect(corolla[0]).toMatchObject({
      productId: 'prod-001',
      quantity: 5,
      source: 'VEHICLE',
      ruleId: 'rule-corolla',
    });

    const n300 = await settle(
      firstValueFrom(
        repo.resolve(BUSINESS_ID, 'st-oil', { brand: 'Chevrolet', line: 'N300', year: 2019 }),
      ),
    );
    expect(n300[0]).toMatchObject({ productId: 'prod-003', quantity: 3, source: 'VEHICLE' });

    const general = await settle(
      firstValueFrom(repo.resolve(BUSINESS_ID, 'st-oil', { brand: 'Foton', line: 'Aumark' })),
    );
    expect(general[0]).toMatchObject({ productId: 'prod-001', quantity: 4, source: 'GENERAL' });
  });

  it('rechaza duplicados y productos inactivos', async () => {
    await expect(
      settle(
        firstValueFrom(
          repo.create(BUSINESS_ID, {
            serviceTypeId: 'st-oil',
            productId: 'prod-001',
            defaultQuantity: 1,
            unit: 'L',
            status: 'ACTIVE',
          }),
        ),
      ),
    ).rejects.toThrow(/ya está sugerido/);

    await expect(
      settle(
        firstValueFrom(
          repo.create(BUSINESS_ID, {
            serviceTypeId: 'st-oil',
            productId: 'prod-004',
            defaultQuantity: 1,
            unit: 'L',
            status: 'ACTIVE',
          }),
        ),
      ),
    ).rejects.toThrow(/inactivo/);
  });

  it('frenos y filtro pueden sugerir el mismo producto', async () => {
    const brakes = await settle(firstValueFrom(repo.resolve(BUSINESS_ID, 'st-brakes', null)));
    const filter = await settle(firstValueFrom(repo.resolve(BUSINESS_ID, 'st-filter', null)));
    expect(brakes.some((line) => line.productId === 'prod-002')).toBe(true);
    expect(filter.some((line) => line.productId === 'prod-002')).toBe(true);
    expect(brakes.find((line) => line.productId === 'prod-002')?.quantity).not.toBe(
      filter.find((line) => line.productId === 'prod-002')?.quantity,
    );
  });
});
