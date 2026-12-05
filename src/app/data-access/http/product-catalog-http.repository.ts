/**
 * Catálogo de categorías y marcas contra Nest (contrato 09b).
 */
import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, map, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { toApiError } from '../../core/http/api-error';
import {
  CreateProductBrandPayload,
  CreateProductCategoryPayload,
  ProductBrand,
  ProductCategory,
  UpdateProductBrandPayload,
  UpdateProductCategoryPayload,
} from '../models/product-catalog.model';
import { ProductCatalogRepository } from '../repositories/product-catalog.repository';

@Injectable()
export class ProductCatalogHttpRepository extends ProductCatalogRepository {
  private readonly http = inject(HttpClient);
  private readonly base = environment.apiBaseUrl;

  listCategories(
    businessId: string,
    query: { search?: string; activeOnly?: boolean; tree?: boolean } = {},
  ): Observable<ProductCategory[]> {
    let params = new HttpParams();
    if (query.search) params = params.set('search', query.search);
    if (query.activeOnly) params = params.set('activeOnly', 'true');
    if (query.tree !== false) params = params.set('tree', 'true');
    return this.http
      .get<{ data: ProductCategory[] }>(
        `${this.base}/businesses/${businessId}/product-categories`,
        { params },
      )
      .pipe(
        map((res) => res.data),
        catchError((error) => throwError(() => toApiError(error))),
      );
  }

  getCategory(businessId: string, id: string): Observable<ProductCategory> {
    return this.http
      .get<ProductCategory>(`${this.base}/businesses/${businessId}/product-categories/${id}`)
      .pipe(catchError((error) => throwError(() => toApiError(error))));
  }

  createCategory(
    businessId: string,
    payload: CreateProductCategoryPayload,
  ): Observable<ProductCategory> {
    return this.http
      .post<ProductCategory>(`${this.base}/businesses/${businessId}/product-categories`, payload)
      .pipe(catchError((error) => throwError(() => toApiError(error))));
  }

  updateCategory(
    businessId: string,
    id: string,
    payload: UpdateProductCategoryPayload,
  ): Observable<ProductCategory> {
    return this.http
      .patch<ProductCategory>(
        `${this.base}/businesses/${businessId}/product-categories/${id}`,
        payload,
      )
      .pipe(catchError((error) => throwError(() => toApiError(error))));
  }

  setCategoryActive(
    businessId: string,
    id: string,
    isActive: boolean,
  ): Observable<ProductCategory> {
    return this.http
      .post<ProductCategory>(
        `${this.base}/businesses/${businessId}/product-categories/${id}/status`,
        { isActive },
      )
      .pipe(catchError((error) => throwError(() => toApiError(error))));
  }

  listBrands(
    businessId: string,
    query: { search?: string; activeOnly?: boolean } = {},
  ): Observable<ProductBrand[]> {
    let params = new HttpParams();
    if (query.search) params = params.set('search', query.search);
    if (query.activeOnly) params = params.set('activeOnly', 'true');
    return this.http
      .get<{ data: ProductBrand[] }>(`${this.base}/businesses/${businessId}/product-brands`, {
        params,
      })
      .pipe(
        map((res) => res.data),
        catchError((error) => throwError(() => toApiError(error))),
      );
  }

  getBrand(businessId: string, id: string): Observable<ProductBrand> {
    return this.http
      .get<ProductBrand>(`${this.base}/businesses/${businessId}/product-brands/${id}`)
      .pipe(catchError((error) => throwError(() => toApiError(error))));
  }

  createBrand(businessId: string, payload: CreateProductBrandPayload): Observable<ProductBrand> {
    return this.http
      .post<ProductBrand>(`${this.base}/businesses/${businessId}/product-brands`, payload)
      .pipe(catchError((error) => throwError(() => toApiError(error))));
  }

  updateBrand(
    businessId: string,
    id: string,
    payload: UpdateProductBrandPayload,
  ): Observable<ProductBrand> {
    return this.http
      .patch<ProductBrand>(`${this.base}/businesses/${businessId}/product-brands/${id}`, payload)
      .pipe(catchError((error) => throwError(() => toApiError(error))));
  }

  setBrandActive(businessId: string, id: string, isActive: boolean): Observable<ProductBrand> {
    return this.http
      .post<ProductBrand>(`${this.base}/businesses/${businessId}/product-brands/${id}/status`, {
        isActive,
      })
      .pipe(catchError((error) => throwError(() => toApiError(error))));
  }
}
