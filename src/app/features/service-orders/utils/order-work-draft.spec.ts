/**
 * Diff del borrador de edición de orden.
 */
import { describe, expect, it } from 'vitest';
import { ServiceOrder } from '../../../data-access/models';
import {
  buildOrderWorkOps,
  cloneOrder,
  isDraftItemId,
  ordersEqualForWork,
} from './order-work-draft';

const base: ServiceOrder = {
  id: 'ord-1',
  businessId: 'biz',
  orderNumber: '1',
  customerId: 'c1',
  vehicleId: 'v1',
  status: 'OPEN',
  openedAt: '2026-01-01T00:00:00Z',
  mileage: 1000,
  items: [
    {
      id: 'i-1',
      serviceTypeId: 'st-1',
      serviceTypeCode: '01',
      serviceTypeName: 'Aceite',
      productUsages: [
        {
          productId: 'p-1',
          productName: 'Aceite',
          quantity: 4,
          plannedQuantity: 4,
          unit: 'L',
        },
      ],
    },
  ],
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-01T00:00:00Z',
};

describe('order-work-draft', () => {
  it('cloneOrder no comparte referencias', () => {
    const copy = cloneOrder(base);
    copy.items[0].productUsages[0].quantity = 9;
    expect(base.items[0].productUsages[0].quantity).toBe(4);
  });

  it('detecta ítem draft y cambio de cantidad', () => {
    const draft = cloneOrder(base);
    draft.items[0].productUsages[0].quantity = 5;
    draft.items[0].productUsages[0].plannedQuantity = 5;
    draft.items.push({
      id: 'draft-abc',
      serviceTypeId: 'st-2',
      serviceTypeCode: '02',
      serviceTypeName: 'Filtro',
      origin: 'ADDITIONAL',
      productUsages: [],
    });
    const ops = buildOrderWorkOps(base, draft);
    expect(ops.some((op) => op.kind === 'updateUsage')).toBe(true);
    expect(ops.some((op) => op.kind === 'addItem' && op.serviceTypeId === 'st-2')).toBe(true);
    expect(isDraftItemId('draft-abc')).toBe(true);
    expect(ordersEqualForWork(base, draft)).toBe(false);
  });
});
