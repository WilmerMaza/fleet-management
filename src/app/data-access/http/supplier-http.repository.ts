/**
 * Catálogo de proveedores contra Nest (contrato 25).
 */
import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, map, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { toApiError } from '../../core/http/api-error';
import {
  CreateSupplierPayload,
  ListSuppliersQuery,
  Supplier,
  UpdateSupplierPayload,
} from '../models/supplier.model';
import { SupplierRepository } from '../repositories/supplier.repository';

@Injectable()
export class SupplierHttpRepository extends SupplierRepository {
  private readonly http = inject(HttpClient);
  private readonly base = environment.apiBaseUrl;

  list(businessId: string, query: ListSuppliersQuery = {}): Observable<Supplier[]> {
    let params = new HttpParams();
    if (query.search) params = params.set('search', query.search);
    if (query.activeOnly) params = params.set('activeOnly', 'true');
    return this.http
      .get<{ data: Supplier[] }>(`${this.base}/businesses/${businessId}/suppliers`, { params })
      .pipe(
        map((res) => res.data),
        catchError((error) => throwError(() => toApiError(error))),
      );
  }

  getById(businessId: string, id: string): Observable<Supplier> {
    return this.http
      .get<Supplier>(`${this.base}/businesses/${businessId}/suppliers/${id}`)
      .pipe(catchError((error) => throwError(() => toApiError(error))));
  }

  create(businessId: string, payload: CreateSupplierPayload): Observable<Supplier> {
    return this.http
      .post<Supplier>(`${this.base}/businesses/${businessId}/suppliers`, payload)
      .pipe(catchError((error) => throwError(() => toApiError(error))));
  }

  update(businessId: string, id: string, payload: UpdateSupplierPayload): Observable<Supplier> {
    return this.http
      .patch<Supplier>(`${this.base}/businesses/${businessId}/suppliers/${id}`, payload)
      .pipe(catchError((error) => throwError(() => toApiError(error))));
  }

  setActive(businessId: string, id: string, isActive: boolean): Observable<Supplier> {
    return this.http
      .post<Supplier>(`${this.base}/businesses/${businessId}/suppliers/${id}/status`, {
        isActive,
      })
      .pipe(catchError((error) => throwError(() => toApiError(error))));
  }
}
