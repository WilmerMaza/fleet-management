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
import {
  AdjustStockPayload,
  CreatePurchaseReceiptPayload,
  InventoryMovement,
  ProductListQuery,
  Paginated,
  Product,
  PurchaseReceipt,
} from '../models';
import { InventoryRepository } from '../repositories/inventory.repository';

interface ProductDto {
  id: string;
  businessId: string;
  sku: string;
  name: string;
  description?: string | null;
  unit: string;
  categoryId?: string | null;
  brandId?: string | null;
  rootCategoryId?: string | null;
  subcategoryId?: string | null;
  rootCategoryName?: string | null;
  category?: { id: string; name: string; parentId?: string | null; isActive?: boolean } | null;
  brand?: { id: string; name: string; isActive?: boolean } | null;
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

interface PurchaseReceiptDto {
  id: string;
  businessId: string;
  supplierId?: string | null;
  supplierName: string;
  documentRef?: string | null;
  receivedAt: string;
  notes?: string | null;
  operationKey?: string | null;
  createdBy: string;
  createdAt: string;
  lines: {
    id: string;
    productId: string;
    quantity: string;
    unit: string;
    movementId?: string | null;
  }[];
}

interface PageDto<T> {
  data: T[];
  meta: { page: number; pageSize: number; total: number };
}

@Injectable()
export class InventoryHttpRepository extends InventoryRepository {
  private readonly http = inject(HttpClient);
  private readonly base = environment.apiBaseUrl;

  listProducts(businessId: string, query: ProductListQuery = {}): Observable<Paginated<Product>> {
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
    if (query.categoryId) {
      params = params.set('categoryId', query.categoryId);
    }
    if (query.brandId) {
      params = params.set('brandId', query.brandId);
    }
    if (query.lowStock) {
      params = params.set('lowStock', 'true');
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
        description: payload.description ?? null,
        unit: payload.unit,
        categoryId: payload.categoryId ?? undefined,
        brandId: payload.brandId ?? undefined,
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
    const body: Record<string, unknown> = {};
    if (payload.sku !== undefined) {
      body['sku'] = payload.sku;
    }
    if (payload.name !== undefined) {
      body['name'] = payload.name;
    }
    if (payload.description !== undefined) {
      body['description'] = payload.description ?? null;
    }
    if (payload.unit !== undefined) {
      body['unit'] = payload.unit;
    }
    if (payload.minStock !== undefined) {
      body['minStock'] = decimal3(payload.minStock);
    }
    if ('price' in payload) {
      body['salePrice'] = payload.price == null ? null : decimal2(payload.price);
    }
    if ('categoryId' in payload) {
      body['categoryId'] = payload.categoryId ?? null;
    }
    if ('brandId' in payload) {
      body['brandId'] = payload.brandId ?? null;
    }
    return this.http
      .patch<ProductDto>(`${this.base}/businesses/${businessId}/products/${id}`, body)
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
        operationKey: payload.operationKey,
      })
      .pipe(
        map(toMovement),
        catchError((error) => throwError(() => toApiError(error))),
      );
  }

  registerExit(
    businessId: string,
    payload: {
      productId: string;
      quantity: number;
      reason: string;
      operationKey?: string;
      operatedAt?: string;
    },
  ): Observable<InventoryMovement> {
    return this.http
      .post<MovementDto>(`${this.base}/businesses/${businessId}/inventory-exits`, {
        productId: payload.productId,
        quantity: decimal3(payload.quantity),
        reason: payload.reason,
        operationKey: payload.operationKey,
        operatedAt: payload.operatedAt,
      })
      .pipe(
        map(toMovement),
        catchError((error) => throwError(() => toApiError(error))),
      );
  }

  adjustStock(businessId: string, payload: AdjustStockPayload): Observable<InventoryMovement> {
    return this.http
      .post<MovementDto>(`${this.base}/businesses/${businessId}/inventory-adjustments`, {
        productId: payload.productId,
        targetStock: decimal3(payload.targetStock),
        reason: payload.reason,
        operationKey: payload.operationKey,
      })
      .pipe(
        map(toMovement),
        catchError((error) => throwError(() => toApiError(error))),
      );
  }

  createPurchaseReceipt(
    businessId: string,
    payload: CreatePurchaseReceiptPayload,
  ): Observable<PurchaseReceipt> {
    return this.http
      .post<PurchaseReceiptDto>(`${this.base}/businesses/${businessId}/purchase-receipts`, {
        supplierId: payload.supplierId,
        documentRef: payload.documentRef,
        receivedAt: payload.receivedAt,
        notes: payload.notes,
        operationKey: payload.operationKey,
        lines: payload.lines.map((line) => ({
          productId: line.productId,
          quantity: decimal3(line.quantity),
          unit: line.unit,
        })),
      })
      .pipe(
        map(toPurchaseReceipt),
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
    description: dto.description ?? undefined,
    unit: dto.unit,
    categoryId: dto.categoryId ?? null,
    brandId: dto.brandId ?? null,
    rootCategoryId: dto.rootCategoryId ?? null,
    subcategoryId: dto.subcategoryId ?? null,
    rootCategoryName: dto.rootCategoryName ?? null,
    category: dto.category
      ? {
          id: dto.category.id,
          name: dto.category.name,
          parentId: dto.category.parentId ?? null,
          isActive: dto.category.isActive,
        }
      : null,
    brand: dto.brand
      ? {
          id: dto.brand.id,
          name: dto.brand.name,
          isActive: dto.brand.isActive,
        }
      : null,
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

function toPurchaseReceipt(dto: PurchaseReceiptDto): PurchaseReceipt {
  return {
    id: dto.id,
    businessId: dto.businessId,
    supplierName: dto.supplierName,
    documentRef: dto.documentRef ?? undefined,
    receivedAt: dto.receivedAt,
    notes: dto.notes ?? undefined,
    operationKey: dto.operationKey ?? undefined,
    createdBy: dto.createdBy,
    createdAt: dto.createdAt,
    lines: dto.lines.map((line) => ({
      id: line.id,
      productId: line.productId,
      quantity: Number(line.quantity),
      unit: line.unit,
      movementId: line.movementId ?? undefined,
    })),
  };
}

function decimal3(value: number): string {
  return Number(value).toFixed(3);
}

function decimal2(value: number): string {
  return Number(value).toFixed(2);
}
