import { Observable } from 'rxjs';
import { InventoryMovement, ListQuery, Paginated, Product } from '../models';

export abstract class InventoryRepository {
  abstract listProducts(businessId: string, query?: ListQuery): Observable<Paginated<Product>>;
  abstract getProduct(businessId: string, id: string): Observable<Product>;
  abstract createProduct(businessId: string, payload: Omit<Product, 'id' | 'businessId' | 'createdAt' | 'updatedAt'>): Observable<Product>;
  abstract updateProduct(businessId: string, id: string, payload: Partial<Product>): Observable<Product>;
  abstract listMovements(businessId: string, productId?: string): Observable<InventoryMovement[]>;
  abstract registerMovement(
    businessId: string,
    payload: Omit<InventoryMovement, 'id' | 'businessId' | 'balanceAfter' | 'createdAt'>,
  ): Observable<InventoryMovement>;
}
