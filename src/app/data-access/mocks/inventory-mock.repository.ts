import { Injectable } from '@angular/core';
import { delay, Observable, of, throwError } from 'rxjs';
import { InventoryRepository } from '../repositories/inventory.repository';
import { InventoryMovement, ListQuery, Paginated, Product } from '../models';
import { mockDb } from './mock-db';

@Injectable()
export class InventoryMockRepository extends InventoryRepository {
  listProducts(businessId: string, query: ListQuery = {}): Observable<Paginated<Product>> {
    let items = mockDb.products.filter((p) => p.businessId === businessId);
    if (query.search) {
      const q = query.search.toLowerCase();
      items = items.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q) ||
          (p.category ?? '').toLowerCase().includes(q),
      );
    }
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 50;
    const start = (page - 1) * pageSize;
    return of({
      items: items.slice(start, start + pageSize),
      total: items.length,
      page,
      pageSize,
    }).pipe(delay(150));
  }

  getProduct(businessId: string, id: string): Observable<Product> {
    const item = mockDb.products.find((p) => p.businessId === businessId && p.id === id);
    return item ? of(item).pipe(delay(80)) : throwError(() => new Error('Producto no encontrado'));
  }

  createProduct(
    businessId: string,
    payload: Omit<Product, 'id' | 'businessId' | 'createdAt' | 'updatedAt'>,
  ): Observable<Product> {
    const stamp = mockDb.stamp();
    const product: Product = {
      ...payload,
      id: mockDb.id('prod'),
      businessId,
      createdAt: stamp,
      updatedAt: stamp,
    };
    mockDb.products.unshift(product);
    return of(product).pipe(delay(150));
  }

  updateProduct(businessId: string, id: string, payload: Partial<Product>): Observable<Product> {
    const idx = mockDb.products.findIndex((p) => p.businessId === businessId && p.id === id);
    if (idx < 0) {
      return throwError(() => new Error('Producto no encontrado'));
    }
    mockDb.products[idx] = {
      ...mockDb.products[idx],
      ...payload,
      id,
      businessId,
      updatedAt: mockDb.stamp(),
    };
    return of(mockDb.products[idx]).pipe(delay(150));
  }

  listMovements(businessId: string, productId?: string): Observable<InventoryMovement[]> {
    let items = mockDb.inventoryMovements.filter((m) => m.businessId === businessId);
    if (productId) {
      items = items.filter((m) => m.productId === productId);
    }
    return of(items).pipe(delay(120));
  }

  registerMovement(
    businessId: string,
    payload: Omit<InventoryMovement, 'id' | 'businessId' | 'balanceAfter' | 'createdAt'>,
  ): Observable<InventoryMovement> {
    const product = mockDb.products.find((p) => p.id === payload.productId && p.businessId === businessId);
    if (!product) {
      return throwError(() => new Error('Producto no encontrado'));
    }
    let nextStock = product.stock;
    if (payload.type === 'ENTRY' || payload.type === 'RETURN') {
      nextStock += payload.quantity;
    } else if (payload.type === 'EXIT' || payload.type === 'TRANSFER') {
      if (product.stock < payload.quantity) {
        return throwError(() => new Error('Stock insuficiente'));
      }
      nextStock -= payload.quantity;
    } else if (payload.type === 'ADJUSTMENT') {
      nextStock = payload.quantity;
    }
    const stamp = mockDb.stamp();
    product.stock = nextStock;
    product.updatedAt = stamp;
    const movement: InventoryMovement = {
      ...payload,
      id: mockDb.id('im'),
      businessId,
      balanceAfter: nextStock,
      createdAt: stamp,
    };
    mockDb.inventoryMovements.unshift(movement);
    return of(movement).pipe(delay(150));
  }
}
