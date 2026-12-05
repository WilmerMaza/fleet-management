/**
 * Borrador local del modo edición de una orden.
 *
 * Clona el estado, detecta ítems nuevos (`draft-…`) y calcula operaciones
 * para persistir al Guardar sin haber tocado la API antes.
 */
import {
  ServiceOrder,
  ServiceOrderItem,
  ServiceOrderProductUsage,
  plannedQuantityOf,
} from '../../../data-access/models';

export type OrderWorkOp =
  | {
      kind: 'addItem';
      serviceTypeId: string;
      serviceTypeCode: string;
      serviceTypeName: string;
      productUsages: ServiceOrderProductUsage[];
    }
  | {
      kind: 'addUsage';
      itemId: string;
      usage: ServiceOrderProductUsage;
    }
  | {
      kind: 'updateUsage';
      itemId: string;
      productId: string;
      patch: Partial<ServiceOrderProductUsage>;
    }
  | {
      kind: 'removeUsage';
      itemId: string;
      productId: string;
    };

export function cloneOrder(order: ServiceOrder): ServiceOrder {
  return structuredClone(order);
}

export function isDraftItemId(id: string): boolean {
  return id.startsWith('draft-');
}

export function newDraftItemId(): string {
  const uuid =
    typeof crypto !== 'undefined' && 'randomUUID' in crypto
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  return `draft-${uuid}`;
}

export function ordersEqualForWork(a: ServiceOrder, b: ServiceOrder): boolean {
  return JSON.stringify(workFingerprint(a)) === JSON.stringify(workFingerprint(b));
}

function workFingerprint(order: ServiceOrder): unknown {
  return {
    observations: order.observations ?? '',
    items: order.items.map((item) => ({
      id: item.id,
      serviceTypeId: item.serviceTypeId,
      origin: item.origin ?? 'INITIAL',
      productUsages: item.productUsages.map((u) => ({
        productId: u.productId,
        quantity: plannedQuantityOf(u),
        unit: u.unit,
        unitPrice: u.unitPrice ?? null,
      })),
    })),
  };
}

/** Diff baseline → draft para persistir en Guardar. */
export function buildOrderWorkOps(baseline: ServiceOrder, draft: ServiceOrder): OrderWorkOp[] {
  const ops: OrderWorkOp[] = [];
  const baselineById = new Map(baseline.items.map((item) => [item.id, item]));

  for (const item of draft.items) {
    if (isDraftItemId(item.id)) {
      ops.push({
        kind: 'addItem',
        serviceTypeId: item.serviceTypeId,
        serviceTypeCode: item.serviceTypeCode,
        serviceTypeName: item.serviceTypeName,
        productUsages: item.productUsages.map((u) => ({ ...u })),
      });
      continue;
    }

    const before = baselineById.get(item.id);
    if (!before) {
      continue;
    }
    ops.push(...diffUsages(item.id, before, item));
  }

  return ops;
}

function diffUsages(
  itemId: string,
  before: ServiceOrderItem,
  after: ServiceOrderItem,
): OrderWorkOp[] {
  const ops: OrderWorkOp[] = [];
  const beforeByProduct = new Map(before.productUsages.map((u) => [u.productId, u]));
  const afterByProduct = new Map(after.productUsages.map((u) => [u.productId, u]));

  for (const productId of beforeByProduct.keys()) {
    if (!afterByProduct.has(productId)) {
      ops.push({ kind: 'removeUsage', itemId, productId });
    }
  }

  for (const [productId, usage] of afterByProduct) {
    const prev = beforeByProduct.get(productId);
    if (!prev) {
      ops.push({ kind: 'addUsage', itemId, usage: { ...usage } });
      continue;
    }
    const qtyChanged = plannedQuantityOf(prev) !== plannedQuantityOf(usage);
    const unitChanged = prev.unit !== usage.unit;
    const priceChanged = (prev.unitPrice ?? null) !== (usage.unitPrice ?? null);
    const nameChanged = prev.productName !== usage.productName;
    if (qtyChanged || unitChanged || priceChanged || nameChanged) {
      ops.push({
        kind: 'updateUsage',
        itemId,
        productId,
        patch: {
          quantity: plannedQuantityOf(usage),
          plannedQuantity: plannedQuantityOf(usage),
          unit: usage.unit,
          unitPrice: usage.unitPrice,
          productName: usage.productName,
          sku: usage.sku,
        },
      });
    }
  }

  return ops;
}
