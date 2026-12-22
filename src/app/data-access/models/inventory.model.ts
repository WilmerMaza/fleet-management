import { Auditable, EntityStatus, ListQuery } from './common.model';

/** Filtros de `GET .../products`. `lowStock`: solo productos con `stock <= minStock`. */
export type ProductListQuery = ListQuery & { lowStock?: boolean };

/** Resumen de categoría/marca embebido en producto (API Nest). */
export interface ProductClassificationRef {
  id: string;
  name: string;
  parentId?: string | null;
  isActive?: boolean;
}

export interface Product extends Auditable {
  id: string;
  businessId: string;
  sku: string;
  name: string;
  /** Hoja de clasificación (categoría o subcategoría). */
  categoryId?: string | null;
  brandId?: string | null;
  rootCategoryId?: string | null;
  subcategoryId?: string | null;
  /** Nombre de la categoría raíz (si la hoja es subcategoría). */
  rootCategoryName?: string | null;
  /** Relación embebida (API) o null. */
  category?: ProductClassificationRef | null;
  brand?: ProductClassificationRef | null;
  /** Texto libre; en API → `description`. Distinto de categoría. */
  description?: string;
  reference?: string;
  unit: string;
  stock: number;
  minStock: number;
  /** Costo de adquisición — no usar en FE ni valoración (doc 11). */
  cost?: number;
  /** Precio de venta (front). API: `salePrice`. Opcional. */
  price?: number;
  status: EntityStatus;
}

export type InventoryMovementType = 'ENTRY' | 'EXIT' | 'ADJUSTMENT' | 'RETURN' | 'TRANSFER';

export interface InventoryMovement {
  id: string;
  businessId: string;
  productId: string;
  type: InventoryMovementType;
  quantity: number;
  balanceAfter: number;
  reason?: string;
  relatedEntityType?: string;
  relatedEntityId?: string;
  /** Movimiento original que esta entrada compensa. El original no se edita. */
  reversesMovementId?: string;
  /** Clave de idempotencia. Una segunda escritura con la misma clave no mueve stock. */
  operationKey?: string;
  createdAt: string;
  createdBy?: string;
}

/** Recepción de compra (inventario). No es factura. */
export interface PurchaseReceiptLine {
  id: string;
  productId: string;
  quantity: number;
  unit: string;
  movementId?: string;
}

export interface PurchaseReceipt {
  id: string;
  businessId: string;
  /** Nullable en históricos previos al catálogo. */
  supplierId?: string | null;
  /** Snapshot del nombre al momento de la recepción. */
  supplierName: string;
  documentRef?: string;
  receivedAt: string;
  notes?: string;
  operationKey?: string;
  createdBy: string;
  createdAt: string;
  lines: PurchaseReceiptLine[];
}

export interface CreatePurchaseReceiptPayload {
  supplierId: string;
  documentRef?: string;
  receivedAt: string;
  notes?: string;
  operationKey?: string;
  lines: { productId: string; quantity: number; unit: string }[];
}

export interface AdjustStockPayload {
  productId: string;
  targetStock: number;
  reason: string;
  operationKey?: string;
}
