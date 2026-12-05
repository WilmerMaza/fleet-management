/**
 * Catálogo de tipos de servicio contra el API Nest (contrato 05).
 */
import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, map, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { toApiError } from '../../core/http/api-error';
import { ServiceType } from '../models';
import { ServiceCatalogRepository } from '../repositories/service-catalog.repository';

@Injectable()
export class ServiceCatalogHttpRepository extends ServiceCatalogRepository {
  private readonly http = inject(HttpClient);
  private readonly base = environment.apiBaseUrl;

  list(businessId: string): Observable<ServiceType[]> {
    return this.http.get<ServiceType[]>(`${this.base}/businesses/${businessId}/service-types`).pipe(
      map((rows) => rows.map(normalizeServiceType)),
      catchError((error) => throwError(() => toApiError(error))),
    );
  }

  create(
    businessId: string,
    payload: Omit<ServiceType, 'id' | 'businessId' | 'createdAt' | 'updatedAt'>,
  ): Observable<ServiceType> {
    const body: Record<string, unknown> = {
      code: payload.code,
      name: payload.name,
      status: payload.status,
    };
    if (payload.category) {
      body['category'] = payload.category;
    }
    if (payload.description) {
      body['description'] = payload.description;
    }
    if (payload.parameters) {
      body['parameters'] = payload.parameters;
    }
    return this.http
      .post<ServiceType>(`${this.base}/businesses/${businessId}/service-types`, body)
      .pipe(
        map(normalizeServiceType),
        catchError((error) => throwError(() => toApiError(error))),
      );
  }

  update(businessId: string, id: string, payload: Partial<ServiceType>): Observable<ServiceType> {
    const body: Record<string, unknown> = {};
    if (payload.name !== undefined) {
      body['name'] = payload.name;
    }
    if ('category' in payload) {
      body['category'] = payload.category ?? null;
    }
    if ('description' in payload) {
      body['description'] = payload.description ?? null;
    }
    if (payload.status !== undefined) {
      body['status'] = payload.status;
    }
    if ('parameters' in payload) {
      body['parameters'] = payload.parameters ?? null;
    }
    return this.http
      .patch<ServiceType>(`${this.base}/businesses/${businessId}/service-types/${id}`, body)
      .pipe(
        map(normalizeServiceType),
        catchError((error) => throwError(() => toApiError(error))),
      );
  }
}

function normalizeServiceType(row: ServiceType): ServiceType {
  return {
    ...row,
    category: row.category ?? undefined,
    description: row.description ?? undefined,
    parameters: row.parameters ?? undefined,
  };
}
