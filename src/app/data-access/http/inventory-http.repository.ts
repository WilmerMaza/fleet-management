/**
 * Productos e inventario contra el API Nest.
 *
 * Adapta decimales string y `{ data, meta }` al contrato Angular vigente.
 */
import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, map, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { toApiError } from '../../core/http/api-error';
import { InventoryMovement, ListQuery, Paginated, Product } from '../models';
import { InventoryRepository } from '../repositories/inventory.repository';

interface ProductDto {
  id: string;
  businessId: string;
  sku: string;
  name: string;
  description?: string | null;
  unit: string;
  categoryId?: string | null;
  stock: string;
  minStock: string;
  salePrice: string | null;
  status: Product['status'];
  createdAt: string;
  updatedAt: string;
}

interface MovementDto {
  id: string;
  businessId: string;
  productId: string;
  type: InventoryMovement['type'];
  quantity: string;
  stockAfter?: string;
  balanceAfter?: string;
  reason?: string | null;
  relatedEntityType?: string | null;
  relatedEntityId?: string | null;
  reversesMovementId?: string | null;
  operationKey?: string | null;
  createdAt: string;
  createdBy?: string;
}

interface PageDto<T> {
  data: T[];
  meta: { page: number; pageSize: number; total: number };
}

@Injectable()
export class InventoryHttpRepository extends InventoryRepository {
  private readonly http = inject(HttpClient);
  private readonly base = environment.apiBaseUrl;

  listProducts(businessId: string, query: ListQuery = {}): Observable<Paginated<Product>> {
    let params = new HttpParams();
    if (query.search) {
      params = params.set('search', query.search);
    }
    if (query.page) {
      params = params.set('page', String(query.page));
    }
    if (query.pageSize) {
      params = params.set('pageSize', String(query.pageSize));
    }
    if (query.status) {
      params = params.set('status', query.status);
    }
    return this.http
      .get<PageDto<ProductDto>>(`${this.base}/businesses/${businessId}/products`, { params })
      .pipe(
        map((page) => ({
          items: page.data.map(toProduct),
          total: page.meta.total,
          page: page.meta.page,
          pageSize: page.meta.pageSize,
        })),
        catchError((error) => throwError(() => toApiError(error))),
      );
  }

  getProduct(businessId: string, id: string): Observable<Product> {
    return this.http.get<ProductDto>(`${this.base}/businesses/${businessId}/products/${id}`).pipe(
      map(toProduct),
      catchError((error) => throwError(() => toApiError(error))),
    );
  }

  createProduct(
    businessId: string,
    payload: Omit<Product, 'id' | 'businessId' | 'createdAt' | 'updatedAt'>,
  ): Observable<Product> {
    return this.http
      .post<ProductDto>(`${this.base}/businesses/${businessId}/products`, {
        sku: payload.sku,
        name: payload.name,
        description: payload.category ?? payload.reference,
        unit: payload.unit,
        initialStock: decimal3(payload.stock),
        minStock: decimal3(payload.minStock),
        salePrice: payload.price == null ? null : decimal2(payload.price),
      })
      .pipe(
        map(toProduct),
        catchError((error) => throwError(() => toApiError(error))),
      );
  }

  updateProduct(businessId: string, id: string, payload: Partial<Product>): Observable<Product> {
    return this.http
      .patch<ProductDto>(`${this.base}/businesses/${businessId}/products/${id}`, {
        sku: payload.sku,
        name: payload.name,
        description: payload.category,
        unit: payload.unit,
        minStock: payload.minStock == null ? undefined : decimal3(payload.minStock),
        salePrice: payload.price == null ? undefined : decimal2(payload.price),
      })
      .pipe(
        map(toProduct),
        catchError((error) => throwError(() => toApiError(error))),
      );
  }

  listMovements(businessId: string, productId?: string): Observable<InventoryMovement[]> {
    let params = new HttpParams().set('pageSize', '100');
    if (productId) {
      params = params.set('productId', productId);
    }
    return this.http
      .get<PageDto<MovementDto>>(`${this.base}/businesses/${businessId}/inventory-movements`, {
        params,
      })
      .pipe(
        map((page) => page.data.map(toMovement)),
        catchError((error) => throwError(() => toApiError(error))),
      );
  }

  registerMovement(
    businessId: string,
    payload: Omit<InventoryMovement, 'id' | 'businessId' | 'balanceAfter' | 'createdAt'>,
  ): Observable<InventoryMovement> {
    return this.http
      .post<MovementDto>(`${this.base}/businesses/${businessId}/inventory-movements`, {
        productId: payload.productId,
        type: payload.type,
        quantity: decimal3(payload.quantity),
        reason: payload.reason,
      })
      .pipe(
        map(toMovement),
        catchError((error) => throwError(() => toApiError(error))),
      );
  }
}

function toProduct(dto: ProductDto): Product {
  return {
    id: dto.id,
    businessId: dto.businessId,
    sku: dto.sku,
    name: dto.name,
    category: dto.description ?? undefined,
    unit: dto.unit,
    stock: Number(dto.stock),
    minStock: Number(dto.minStock),
    price: dto.salePrice == null ? undefined : Number(dto.salePrice),
    status: dto.status,
    createdAt: dto.createdAt,
    updatedAt: dto.updatedAt,
  };
}

function toMovement(dto: MovementDto): InventoryMovement {
  return {
    id: dto.id,
    businessId: dto.businessId,
    productId: dto.productId,
    type: dto.type,
    quantity: Number(dto.quantity),
    balanceAfter: Number(dto.balanceAfter ?? dto.stockAfter ?? 0),
    reason: dto.reason ?? undefined,
    relatedEntityType: dto.relatedEntityType ?? undefined,
    relatedEntityId: dto.relatedEntityId ?? undefined,
    reversesMovementId: dto.reversesMovementId ?? undefined,
    operationKey: dto.operationKey ?? undefined,
    createdAt: dto.createdAt,
    createdBy: dto.createdBy,
  };
}

function decimal3(value: number): string {
  return Number(value).toFixed(3);
}

function decimal2(value: number): string {
  return Number(value).toFixed(2);
}
