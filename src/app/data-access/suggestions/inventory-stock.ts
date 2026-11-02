/**
 * Cálculo puro del stock tras un movimiento.
 *
 * Lo usan el mock de inventario y el cierre de orden para que solo exista
 * una regla de existencias. No persiste nada.
 */
import { InventoryMovementType, Product } from '../models/inventory.model';

export function stockAfterMovement(
  stock: number,
  type: InventoryMovementType,
  quantity: number,
): number {
  if (!Number.isFinite(quantity) || quantity < 0) {
    throw new Error('La cantidad del movimiento no es válida');
  }
  if (type === 'ENTRY' || type === 'RETURN') {
    return stock + quantity;
  }
  if (type === 'EXIT' || type === 'TRANSFER') {
    if (stock < quantity) {
      throw new Error('Stock insuficiente');
    }
    return stock - quantity;
  }
  if (stockAfterAdjustment(quantity) < 0) {
    throw new Error('El ajuste no puede dejar stock negativo');
  }
  return quantity;
}

function stockAfterAdjustment(quantity: number): number {
  return quantity;
}

export function assertProductStock(
  product: Product,
  type: InventoryMovementType,
  quantity: number,
): number {
  return stockAfterMovement(product.stock, type, quantity);
}
