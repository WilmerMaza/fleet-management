/**
 * Cierre, sugerencias y ejecución: el alta no mueve stock y el precio
 * copiado no sigue al catálogo.
 */
import { firstValueFrom } from 'rxjs';
import { ServiceOrderProductUsage } from '../models';
import { ServiceOrderMockRepository } from './service-order-mock.repository';
import { ServiceSuggestionMockRepository } from './service-suggestion-mock.repository';
import { mockDb } from './mock-db';

const BUSINESS_ID = 'biz-001';

describe('Ejecución de órdenes y sugerencias', () => {
  const orders = new ServiceOrderMockRepository();
  const suggestions = new ServiceSuggestionMockRepository();
  const stock = mockDb.products.map((item) => ({
    id: item.id,
    stock: item.stock,
    price: item.price,
  }));
  const mileage = mockDb.vehicles.map((item) => ({
    id: item.id,
    currentMileage: item.currentMileage,
  }));
  const orderIds = new Set(mockDb.serviceOrders.map((item) => item.id));
  const movementIds = new Set(mockDb.inventoryMovements.map((item) => item.id));

  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    for (const snap of stock) {
      const product = mockDb.products.find((item) => item.id === snap.id);
      if (product) {
        product.stock = snap.stock;
        product.price = snap.price;
      }
    }
    for (const snap of mileage) {
      const vehicle = mockDb.vehicles.find((item) => item.id === snap.id);
      if (vehicle) {
        vehicle.currentMileage = snap.currentMileage;
      }
    }
    const oil = mockDb.serviceSuggestions.find((item) => item.id === 'sug-oil');
    if (oil) {
      oil.defaultQuantity = 4;
    }
    mockDb.serviceOrders = mockDb.serviceOrders.filter((item) => orderIds.has(item.id));
    mockDb.inventoryMovements = mockDb.inventoryMovements.filter((item) =>
      movementIds.has(item.id),
    );
    mockDb.serviceAuthorizations = [];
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

  function usage(partial: Partial<ServiceOrderProductUsage> = {}): ServiceOrderProductUsage {
    return {
      productId: 'prod-001',
      productName: 'Aceite 5W30',
      sku: 'OIL-5W30',
      quantity: 4,
      plannedQuantity: 4,
      reservedQuantity: 0,
      unit: 'L',
      unitPrice: 28000,
      source: 'SUGGESTED_GENERAL',
      suggestionId: 'sug-oil',
      ...partial,
    };
  }

  it('crear la orden no descuenta ni reserva inventario', async () => {
    const stock = mockDb.products.find((item) => item.id === 'prod-001')!.stock;
    const movements = mockDb.inventoryMovements.length;
    const created = await settle(
      firstValueFrom(
        orders.create(BUSINESS_ID, {
          customerId: 'cust-001',
          vehicleId: 'veh-001',
          status: 'OPEN',
          openedAt: '2026-11-02T12:00:00.000Z',
          mileage: 85430,
          operatorUserId: 'user-operator',
          items: [
            {
              id: 'tmp-1',
              serviceTypeId: 'st-oil',
              serviceTypeCode: 'CAMBIO_ACEITE',
              serviceTypeName: 'Cambio de aceite',
              origin: 'INITIAL',
              executionStatus: 'PLANNED',
              productUsages: [usage()],
            },
          ],
        }),
      ),
    );
    expect(mockDb.products.find((item) => item.id === 'prod-001')!.stock).toBe(stock);
    expect(mockDb.inventoryMovements.length).toBe(movements);
    expect(created.items[0].productUsages[0].reservedQuantity).toBe(0);
    expect(created.items[0].productUsages[0].unitPrice).toBe(28000);
  });

  it('cambiar el catálogo o el precio no reescribe la orden', async () => {
    const created = await settle(
      firstValueFrom(
        orders.create(BUSINESS_ID, {
          customerId: 'cust-001',
          vehicleId: 'veh-002',
          status: 'OPEN',
          openedAt: '2026-11-02T12:00:00.000Z',
          mileage: 120200,
          items: [
            {
              id: 'tmp-2',
              serviceTypeId: 'st-oil',
              serviceTypeCode: 'CAMBIO_ACEITE',
              serviceTypeName: 'Cambio de aceite',
              origin: 'INITIAL',
              executionStatus: 'PLANNED',
              productUsages: [usage({ unitPrice: 28000, plannedQuantity: 4, quantity: 4 })],
            },
          ],
        }),
      ),
    );
    const product = mockDb.products.find((item) => item.id === 'prod-001')!;
    const previousPrice = product.price;
    product.price = 99999;
    await settle(
      firstValueFrom(suggestions.update(BUSINESS_ID, 'sug-oil', { defaultQuantity: 9 })),
    );
    const fresh = await settle(firstValueFrom(orders.getById(BUSINESS_ID, created.id)));
    expect(fresh.items[0].productUsages[0].unitPrice).toBe(28000);
    expect(fresh.items[0].productUsages[0].quantity).toBe(4);
    product.price = previousPrice;
    await settle(
      firstValueFrom(suggestions.update(BUSINESS_ID, 'sug-oil', { defaultQuantity: 4 })),
    );
  });

  it('un adicional no se marca realizado sin autorización, y el consumo no mueve stock hasta el cierre', async () => {
    const created = await settle(
      firstValueFrom(
        orders.create(BUSINESS_ID, {
          customerId: 'cust-001',
          vehicleId: 'veh-003',
          status: 'IN_PROGRESS',
          openedAt: '2026-11-02T12:00:00.000Z',
          mileage: 64310,
          items: [
            {
              id: 'tmp-3',
              serviceTypeId: 'st-filter',
              serviceTypeCode: 'CAMBIO_FILTRO',
              serviceTypeName: 'Cambio de filtro',
              origin: 'INITIAL',
              executionStatus: 'PLANNED',
              productUsages: [
                usage({
                  productId: 'prod-002',
                  productName: 'Filtro de aceite Toyota',
                  sku: 'FILT-OIL-TOY',
                  unit: 'UND',
                  quantity: 1,
                  plannedQuantity: 1,
                  unitPrice: 45000,
                }),
              ],
            },
          ],
        }),
      ),
    );
    const actor = { actorUserId: 'user-tech', actorName: 'Carlos Pérez' };
    const withExtra = await settle(
      firstValueFrom(
        orders.addItem(BUSINESS_ID, created.id, {
          serviceTypeId: 'st-brakes',
          serviceTypeCode: 'REVISION_FRENOS',
          serviceTypeName: 'Revisión de frenos',
          productUsages: [],
          ...actor,
        }),
      ),
    );
    const extra = withExtra.items.find((item) => item.serviceTypeId === 'st-brakes')!;
    await expect(
      settle(
        firstValueFrom(orders.recordItemResult(BUSINESS_ID, created.id, extra.id, 'DONE', actor)),
      ),
    ).rejects.toThrow(/autorización/);

    const requested = await settle(
      firstValueFrom(
        orders.requestAuthorization(BUSINESS_ID, created.id, extra.id, actor, 'El cliente acepta'),
      ),
    );
    const pending = requested.items.find((item) => item.id === extra.id)!;
    expect(pending.executionStatus).toBe('PENDING_AUTHORIZATION');
    await settle(
      firstValueFrom(
        orders.decideAuthorization(BUSINESS_ID, created.id, pending.authorizationId!, 'APPROVED', {
          actorUserId: 'user-operator',
          actorName: 'Operador Demo',
        }),
      ),
    );
    const done = await settle(
      firstValueFrom(orders.recordItemResult(BUSINESS_ID, created.id, extra.id, 'DONE', actor)),
    );
    expect(done.items.find((item) => item.id === extra.id)?.executionStatus).toBe('DONE');

    const stock = mockDb.products.find((item) => item.id === 'prod-002')!.stock;
    const consumed = await settle(
      firstValueFrom(
        orders.recordConsumption(BUSINESS_ID, created.id, 'tmp-3', 'prod-002', 1, 0, actor),
      ),
    );
    expect(consumed.items[0].productUsages[0].consumedQuantity).toBe(1);
    expect(mockDb.products.find((item) => item.id === 'prod-002')!.stock).toBe(stock);

    const mileage = mockDb.vehicles.find((item) => item.id === 'veh-003')!.currentMileage;
    await settle(firstValueFrom(orders.complete(BUSINESS_ID, created.id)));
    expect(mockDb.products.find((item) => item.id === 'prod-002')!.stock).toBe(stock - 1);
    expect(
      mockDb.vehicles.find((item) => item.id === 'veh-003')!.currentMileage,
    ).toBeGreaterThanOrEqual(mileage);
  });

  it('un servicio no realizado no descuenta, y un fallo de stock no mueve el kilometraje', async () => {
    const vehicle = mockDb.vehicles.find((item) => item.id === 'veh-004')!;
    const mileage = vehicle.currentMileage;
    const oil = mockDb.products.find((item) => item.id === 'prod-001')!;
    const oilStock = oil.stock;
    const created = await settle(
      firstValueFrom(
        orders.create(BUSINESS_ID, {
          customerId: 'cust-002',
          vehicleId: 'veh-004',
          status: 'OPEN',
          openedAt: '2026-11-02T12:00:00.000Z',
          mileage,
          items: [
            {
              id: 'skip-me',
              serviceTypeId: 'st-oil',
              serviceTypeCode: 'CAMBIO_ACEITE',
              serviceTypeName: 'Cambio de aceite',
              origin: 'INITIAL',
              executionStatus: 'NOT_PERFORMED',
              productUsages: [usage({ quantity: 4, plannedQuantity: 4 })],
            },
            {
              id: 'needs-stock',
              serviceTypeId: 'st-filter',
              serviceTypeCode: 'CAMBIO_FILTRO',
              serviceTypeName: 'Cambio de filtro',
              origin: 'INITIAL',
              executionStatus: 'PLANNED',
              productUsages: [
                usage({
                  productId: 'prod-003',
                  productName: 'Aceite 0W20',
                  quantity: 1000,
                  plannedQuantity: 1000,
                  unitPrice: 36000,
                }),
              ],
            },
          ],
        }),
      ),
    );
    await expect(settle(firstValueFrom(orders.complete(BUSINESS_ID, created.id)))).rejects.toThrow(
      /Stock insuficiente/,
    );
    expect(oil.stock).toBe(oilStock);
    expect(vehicle.currentMileage).toBe(mileage);
    expect(created.status).toBe('OPEN');
  });
});
