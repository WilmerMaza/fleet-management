import { Observable } from 'rxjs';
import {
  AdjustStockPayload,
  CreatePurchaseReceiptPayload,
  InventoryMovement,
  Paginated,
  Product,
  ProductListQuery,
  PurchaseReceipt,
} from '../models';

export abstract class InventoryRepository {
  abstract listProducts(
    businessId: string,
    query?: ProductListQuery,
  ): Observable<Paginated<Product>>;
  abstract getProduct(businessId: string, id: string): Observable<Product>;
  abstract createProduct(
    businessId: string,
    payload: Omit<Product, 'id' | 'businessId' | 'createdAt' | 'updatedAt'>,
  ): Observable<Product>;
  abstract updateProduct(
    businessId: string,
    id: string,
    payload: Partial<Product>,
  ): Observable<Product>;
  abstract listMovements(businessId: string, productId?: string): Observable<InventoryMovement[]>;
  abstract registerMovement(
    businessId: string,
    payload: Omit<InventoryMovement, 'id' | 'businessId' | 'balanceAfter' | 'createdAt'>,
  ): Observable<InventoryMovement>;
  abstract registerExit(
    businessId: string,
    payload: {
      productId: string;
      quantity: number;
      reason: string;
      operationKey?: string;
      operatedAt?: string;
    },
  ): Observable<InventoryMovement>;
  abstract adjustStock(
    businessId: string,
    payload: AdjustStockPayload,
  ): Observable<InventoryMovement>;
  abstract createPurchaseReceipt(
    businessId: string,
    payload: CreatePurchaseReceiptPayload,
  ): Observable<PurchaseReceipt>;
}
