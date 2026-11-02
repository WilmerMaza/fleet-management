/**
 * Venta directa: borrador sin stock, confirmación, pagos y fotografía de precio.
 */
import { firstValueFrom } from 'rxjs';
import { SaleMockRepository } from './sale-mock.repository';
import { mockDb } from './mock-db';

const BUSINESS_ID = 'biz-001';
const admin = { actorUserId: 'user-admin' };
const operator = { actorUserId: 'user-operator' };
const technician = { actorUserId: 'user-tech' };

describe('SaleMockRepository', () => {
  const sales = new SaleMockRepository();
  const stock = mockDb.products.map((item) => ({
    id: item.id,
    stock: item.stock,
    price: item.price,
  }));
  const saleIds = new Set(mockDb.sales.map((item) => item.id));
  const movementIds = new Set(mockDb.inventoryMovements.map((item) => item.id));
  const auditIds = new Set(mockDb.auditLogs.map((item) => item.id));
  const currency = { ...mockDb.commercialCurrency };

  afterEach(() => {
    for (const snap of stock) {
      const product = mockDb.products.find((item) => item.id === snap.id);
      if (product) {
        product.stock = snap.stock;
        product.price = snap.price;
      }
    }
    mockDb.sales = mockDb.sales.filter((item) => saleIds.has(item.id));
    mockDb.salePayments = mockDb.salePayments.filter((item) => saleIds.has(item.saleId));
    mockDb.inventoryMovements = mockDb.inventoryMovements.filter((item) =>
      movementIds.has(item.id),
    );
    mockDb.auditLogs = mockDb.auditLogs.filter((item) => auditIds.has(item.id));
    mockDb.commercialCurrency = { ...currency };
    mockDb.nextSaleNumber = 1;
  });

  it('crea una venta sin orden y sin vehículo, con varios productos y totales enteros', async () => {
    const sale = await firstValueFrom(
      sales.createDraft(
        BUSINESS_ID,
        {
          customerKind: 'REGISTERED',
          customerId: 'cust-001',
          lines: [
            { productId: 'prod-001', quantity: '2' },
            { productId: 'prod-002', quantity: '1' },
          ],
        },
        admin,
      ),
    );
    expect(sale).not.toHaveProperty('vehicleId');
    expect(sale).not.toHaveProperty('serviceOrderId');
    expect(sale.status).toBe('DRAFT');
    expect(sale.paymentStatus).toBe('PENDING');
    expect(sale.billing.status).toBe('NOT_REQUESTED');
    expect(sale.currencyCode).toBe('COP');
    expect(sale.lines).toHaveLength(2);
    expect(sale.totalMinor).toBe(2 * 28000 + 45000);
    expect(sale.taxConfigured).toBe(false);
    expect(sale.taxAmountMinor).toBe(0);
    expect(mockDb.products.find((item) => item.id === 'prod-001')!.stock).toBe(80);
    expect(
      mockDb.inventoryMovements.filter((item) => item.relatedEntityId === sale.id),
    ).toHaveLength(0);
  });

  it('acepta consumidor final y actualiza cantidades consolidando el mismo producto', async () => {
    const sale = await firstValueFrom(
      sales.createDraft(
        BUSINESS_ID,
        { customerKind: 'FINAL_CONSUMER', lines: [{ productId: 'prod-002', quantity: '1' }] },
        operator,
      ),
    );
    expect(sale.customer.displayName).toBe('Consumidor final');
    expect(sale.customerId).toBeUndefined();
    const updated = await firstValueFrom(
      sales.addLine(BUSINESS_ID, sale.id, { productId: 'prod-002', quantity: '2' }, operator),
    );
    expect(updated.lines).toHaveLength(1);
    expect(updated.lines[0].quantityMillis).toBe(3000);
    expect(updated.totalMinor).toBe(135000);
  });

  it('aplica descuento con permiso y rechaza un precio cambiado sin permiso', async () => {
    const sale = await firstValueFrom(
      sales.createDraft(
        BUSINESS_ID,
        { customerKind: 'FINAL_CONSUMER', lines: [{ productId: 'prod-001', quantity: '1' }] },
        operator,
      ),
    );
    const discounted = await firstValueFrom(
      sales.updateLine(BUSINESS_ID, sale.id, sale.lines[0].id, { discountMinor: 3000 }, operator),
    );
    expect(discounted.discountMinor).toBe(3000);
    expect(discounted.totalMinor).toBe(25000);
    await expect(
      firstValueFrom(
        sales.updateLine(
          BUSINESS_ID,
          sale.id,
          sale.lines[0].id,
          { unitPriceMinor: 10000 },
          operator,
        ),
      ),
    ).rejects.toThrow(/permiso/);
    const overridden = await firstValueFrom(
      sales.updateLine(BUSINESS_ID, sale.id, sale.lines[0].id, { unitPriceMinor: 10000 }, admin),
    );
    expect(overridden.lines[0].unitPriceMinor).toBe(10000);
    expect(overridden.lines[0].catalogUnitPriceMinor).toBe(28000);
    expect(overridden.lines[0].priceOverriddenByUserId).toBe('user-admin');
  });

  it('confirma con stock, no confirma dos veces y no confirma si no alcanza', async () => {
    const draft = await firstValueFrom(
      sales.createDraft(
        BUSINESS_ID,
        { customerKind: 'FINAL_CONSUMER', lines: [{ productId: 'prod-001', quantity: '4' }] },
        admin,
      ),
    );
    const oil = mockDb.products.find((item) => item.id === 'prod-001')!;
    expect(oil.stock).toBe(80);
    const confirmed = await firstValueFrom(sales.confirm(BUSINESS_ID, draft.id, admin, 'op-1'));
    expect(confirmed.status).toBe('CONFIRMED');
    expect(confirmed.paymentStatus).toBe('PENDING');
    expect(oil.stock).toBe(76);
    const exits = mockDb.inventoryMovements.filter(
      (item) => item.relatedEntityId === draft.id && item.type === 'EXIT',
    );
    expect(exits).toHaveLength(1);
    expect(exits[0].createdBy).toBe('user-admin');
    const again = await firstValueFrom(sales.confirm(BUSINESS_ID, draft.id, admin, 'op-1'));
    expect(again.status).toBe('CONFIRMED');
    expect(oil.stock).toBe(76);
    await expect(
      firstValueFrom(sales.confirm(BUSINESS_ID, draft.id, admin, 'op-2')),
    ).rejects.toThrow(/ya está confirmada/);

    const short = await firstValueFrom(
      sales.createDraft(
        BUSINESS_ID,
        { customerKind: 'FINAL_CONSUMER', lines: [{ productId: 'prod-001', quantity: '1000' }] },
        admin,
      ),
    );
    await expect(firstValueFrom(sales.confirm(BUSINESS_ID, short.id, admin))).rejects.toThrow(
      /Stock insuficiente/,
    );
    expect(short.status).toBe('DRAFT');
    expect(oil.stock).toBe(76);
  });

  it('cancela con una sola devolución y puede cancelar sin regresar mercancía', async () => {
    const sale = await firstValueFrom(
      sales.createDraft(
        BUSINESS_ID,
        { customerKind: 'FINAL_CONSUMER', lines: [{ productId: 'prod-002', quantity: '2' }] },
        admin,
      ),
    );
    await firstValueFrom(sales.confirm(BUSINESS_ID, sale.id, admin, 'confirm-filter'));
    const filter = mockDb.products.find((item) => item.id === 'prod-002')!;
    expect(filter.stock).toBe(23);
    await firstValueFrom(
      sales.cancel(BUSINESS_ID, sale.id, { returnToStock: true, operationId: 'cancel-1' }, admin),
    );
    expect(filter.stock).toBe(25);
    const returns = mockDb.inventoryMovements.filter(
      (item) => item.relatedEntityId === sale.id && item.type === 'RETURN',
    );
    expect(returns).toHaveLength(1);
    expect(returns[0].reversesMovementId).toBeTruthy();
    await firstValueFrom(
      sales.cancel(BUSINESS_ID, sale.id, { returnToStock: true, operationId: 'cancel-1' }, admin),
    );
    expect(filter.stock).toBe(25);
    expect(
      mockDb.inventoryMovements.filter(
        (item) => item.relatedEntityId === sale.id && item.type === 'RETURN',
      ),
    ).toHaveLength(1);

    const kept = await firstValueFrom(
      sales.createDraft(
        BUSINESS_ID,
        { customerKind: 'FINAL_CONSUMER', lines: [{ productId: 'prod-003', quantity: '1' }] },
        admin,
      ),
    );
    await firstValueFrom(sales.confirm(BUSINESS_ID, kept.id, admin));
    const syn = mockDb.products.find((item) => item.id === 'prod-003')!;
    const afterExit = syn.stock;
    const cancelled = await firstValueFrom(
      sales.cancel(BUSINESS_ID, kept.id, { returnToStock: false, note: 'No volvió' }, admin),
    );
    expect(cancelled.stockReturned).toBe(false);
    expect(syn.stock).toBe(afterExit);
  });

  it('registra pago parcial y luego el saldo, sin marcar pagada al confirmar', async () => {
    const sale = await firstValueFrom(
      sales.createDraft(
        BUSINESS_ID,
        {
          customerKind: 'REGISTERED',
          customerId: 'cust-001',
          lines: [{ productId: 'prod-002', quantity: '1' }],
        },
        operator,
      ),
    );
    const confirmed = await firstValueFrom(sales.confirm(BUSINESS_ID, sale.id, operator));
    expect(confirmed.paymentStatus).toBe('PENDING');
    const partial = await firstValueFrom(
      sales.registerPayment(
        BUSINESS_ID,
        sale.id,
        { amountMinor: 20000, method: 'CASH', operationId: 'pay-1' },
        operator,
      ),
    );
    expect(partial.paymentStatus).toBe('PARTIAL');
    await firstValueFrom(
      sales.registerPayment(
        BUSINESS_ID,
        sale.id,
        { amountMinor: 20000, method: 'CASH', operationId: 'pay-1' },
        operator,
      ),
    );
    const view = await firstValueFrom(sales.getById(BUSINESS_ID, sale.id, operator));
    expect(view.paidMinor).toBe(20000);
    const paid = await firstValueFrom(
      sales.registerPayment(
        BUSINESS_ID,
        sale.id,
        { amountMinor: 25000, method: 'TRANSFER' },
        operator,
      ),
    );
    expect(paid.paymentStatus).toBe('PAID');
    expect(paid.status).toBe('CONFIRMED');
  });

  it('conserva moneda y precio aunque cambie el catálogo, y audita al usuario de sesión', async () => {
    const sale = await firstValueFrom(
      sales.createDraft(
        BUSINESS_ID,
        {
          customerKind: 'REGISTERED',
          customerId: 'cust-001',
          lines: [{ productId: 'prod-001', quantity: '1' }],
        },
        operator,
      ),
    );
    await firstValueFrom(sales.confirm(BUSINESS_ID, sale.id, operator));
    const product = mockDb.products.find((item) => item.id === 'prod-001')!;
    product.price = 99999;
    mockDb.commercialCurrency = { code: 'USD', scale: 2 };
    const view = await firstValueFrom(sales.getById(BUSINESS_ID, sale.id, admin));
    expect(view.sale.currencyCode).toBe('COP');
    expect(view.sale.lines[0].unitPriceMinor).toBe(28000);
    expect(view.sale.lines[0].costMinor).toBe(18000);
    expect(view.sale.customer.displayName).toBe('Juan Pérez');
    const hidden = await firstValueFrom(sales.getById(BUSINESS_ID, sale.id, operator));
    expect(hidden.sale.lines[0].costMinor).toBeUndefined();
    const log = view.activity.find((item) => item.action === 'SALE_CONFIRMED');
    expect(log?.actorUserId).toBe('user-operator');
    expect(log?.metadata?.actorName).toBe('Operador Demo');
    await expect(
      firstValueFrom(
        sales.createDraft(BUSINESS_ID, { customerKind: 'FINAL_CONSUMER', lines: [] }, technician),
      ),
    ).rejects.toThrow(/permiso/);
  });
});
