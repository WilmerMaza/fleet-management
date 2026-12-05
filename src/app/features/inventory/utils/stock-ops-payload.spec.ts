import { describe, expect, it } from 'vitest';
import {
  buildAdjustPayload,
  buildEntryPayload,
  buildExitPayload,
  buildPurchaseReceiptPayload,
  normalizePositiveQty,
  normalizeTargetStock,
} from './stock-ops-payload';

describe('stock-ops-payload', () => {
  it('normalizePositiveQty rechaza cero y negativos', () => {
    expect(normalizePositiveQty(0)).toBeNull();
    expect(normalizePositiveQty(-1)).toBeNull();
    expect(normalizePositiveQty('')).toBeNull();
    expect(normalizePositiveQty(2.5)).toBe(2.5);
  });

  it('normalizeTargetStock permite cero', () => {
    expect(normalizeTargetStock(0)).toBe(0);
    expect(normalizeTargetStock(-0.1)).toBeNull();
  });

  it('buildExitPayload exige motivo limpio', () => {
    const payload = buildExitPayload({
      productId: 'p1',
      quantity: 1,
      reason: '  Merma  ',
      operatedAt: '2026-01-01',
      operationKey: 'exit:1',
    });
    expect(payload.reason).toBe('Merma');
  });

  it('buildAdjustPayload y buildEntryPayload normalizan', () => {
    expect(
      buildAdjustPayload({
        productId: 'p1',
        targetStock: 10,
        reason: ' Conteo ',
        operationKey: 'adj:1',
      }).reason,
    ).toBe('Conteo');
    expect(
      buildEntryPayload({
        productId: 'p1',
        quantity: 3,
        reason: '  ',
        operatedAt: '2026-01-01',
        operationKey: 'entry:1',
      }).reason,
    ).toBeUndefined();
  });

  it('buildPurchaseReceiptPayload limpia líneas', () => {
    const payload = buildPurchaseReceiptPayload({
      supplierId: '  supplier-1  ',
      documentRef: '',
      receivedAt: '2026-01-01T00:00:00.000Z',
      notes: '  ',
      operationKey: 'pr:1',
      lines: [{ productId: 'p1', quantity: 2, unit: ' L ' }],
    });
    expect(payload.supplierId).toBe('supplier-1');
    expect(payload.documentRef).toBeUndefined();
    expect(payload.notes).toBeUndefined();
    expect(payload.lines[0].unit).toBe('L');
  });
});
