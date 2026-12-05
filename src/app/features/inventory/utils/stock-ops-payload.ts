/**
 * Normalización de payloads de operaciones de inventario.
 */
import {
  normalizeOptionalText,
  normalizeRequiredText,
} from '../../../shared/forms/fleet-form-normalize';
import { AdjustStockPayload, CreatePurchaseReceiptPayload } from '../../../data-access/models';

export interface StockEntryFields {
  productId: string;
  quantity: number;
  reason?: string;
  operatedAt: string;
  operationKey: string;
}

export interface StockExitFields {
  productId: string;
  quantity: number;
  reason: string;
  operatedAt: string;
  operationKey: string;
}

export interface StockAdjustFields {
  productId: string;
  targetStock: number;
  reason: string;
  operationKey: string;
}

export interface PurchaseReceiptFormLine {
  productId: string;
  quantity: number;
  unit: string;
}

export interface PurchaseReceiptFields {
  supplierId: string;
  documentRef?: string;
  receivedAt: string;
  notes?: string;
  operationKey: string;
  lines: PurchaseReceiptFormLine[];
}

/** Cantidad > 0 con hasta 3 decimales. Inválido → null. */
export function normalizePositiveQty(value: unknown): number | null {
  if (value === '' || value == null) {
    return null;
  }
  const n = Number(value);
  if (!Number.isFinite(n) || n <= 0) {
    return null;
  }
  return Math.round(n * 1000) / 1000;
}

/** Stock objetivo ≥ 0 con hasta 3 decimales. Inválido → null. */
export function normalizeTargetStock(value: unknown): number | null {
  if (value === '' || value == null) {
    return null;
  }
  const n = Number(value);
  if (!Number.isFinite(n) || n < 0) {
    return null;
  }
  return Math.round(n * 1000) / 1000;
}

export function buildEntryPayload(fields: StockEntryFields): {
  productId: string;
  quantity: number;
  reason?: string;
  operationKey: string;
  operatedAt?: string;
} {
  return {
    productId: fields.productId,
    quantity: fields.quantity,
    reason: normalizeOptionalText(fields.reason),
    operationKey: fields.operationKey,
    operatedAt: fields.operatedAt || undefined,
  };
}

export function buildExitPayload(fields: StockExitFields): {
  productId: string;
  quantity: number;
  reason: string;
  operationKey: string;
  operatedAt?: string;
} {
  return {
    productId: fields.productId,
    quantity: fields.quantity,
    reason: normalizeRequiredText(fields.reason),
    operationKey: fields.operationKey,
    operatedAt: fields.operatedAt || undefined,
  };
}

export function buildAdjustPayload(fields: StockAdjustFields): AdjustStockPayload {
  return {
    productId: fields.productId,
    targetStock: fields.targetStock,
    reason: normalizeRequiredText(fields.reason),
    operationKey: fields.operationKey,
  };
}

export function buildPurchaseReceiptPayload(
  fields: PurchaseReceiptFields,
): CreatePurchaseReceiptPayload {
  return {
    supplierId: fields.supplierId.trim(),
    documentRef: normalizeOptionalText(fields.documentRef),
    receivedAt: fields.receivedAt,
    notes: normalizeOptionalText(fields.notes),
    operationKey: fields.operationKey,
    lines: fields.lines.map((line) => ({
      productId: line.productId,
      quantity: line.quantity,
      unit: normalizeRequiredText(line.unit),
    })),
  };
}

export function newOperationKey(prefix: string): string {
  const uuid =
    typeof crypto !== 'undefined' && 'randomUUID' in crypto
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  return `${prefix}:${uuid}`;
}

export function todayLocalDateInput(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}
