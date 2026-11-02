import { Auditable, EntityStatus } from './common.model';

export interface Product extends Auditable {
  id: string;
  businessId: string;
  sku: string;
  name: string;
  category?: string;
  brand?: string;
  reference?: string;
  unit: string;
  stock: number;
  minStock: number;
  cost?: number;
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
