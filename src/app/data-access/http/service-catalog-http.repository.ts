/**
 * Catálogo de tipos de servicio contra el API Nest (contrato 05).
 *
 * Front `price` ↔ API `salePrice` (mismo patrón que productos).
 */
import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, map, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { toApiError } from '../../core/http/api-error';
import { ServiceType } from '../models';
import { ServiceCatalogRepository } from '../repositories/service-catalog.repository';

interface ServiceTypeDto {
  id: string;
  businessId: string;
  code: string;
  name: string;
  category?: string | null;
  description?: string | null;
  status: ServiceType['status'];
  salePrice?: string | null;
  parameters?: Record<string, unknown> | null;
  createdAt: string;
  updatedAt: string;
}

@Injectable()
export class ServiceCatalogHttpRepository extends ServiceCatalogRepository {
  private readonly http = inject(HttpClient);
  private readonly base = environment.apiBaseUrl;

  list(businessId: string): Observable<ServiceType[]> {
    return this.http
      .get<ServiceTypeDto[]>(`${this.base}/businesses/${businessId}/service-types`)
      .pipe(
        map((rows) => rows.map(toServiceType)),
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
    if (payload.price != null) {
      body['salePrice'] = decimal2(payload.price);
    }
    if (payload.parameters) {
      body['parameters'] = payload.parameters;
    }
    return this.http
      .post<ServiceTypeDto>(`${this.base}/businesses/${businessId}/service-types`, body)
      .pipe(
        map(toServiceType),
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
    if ('price' in payload) {
      body['salePrice'] = payload.price == null ? null : decimal2(payload.price);
    }
    if ('parameters' in payload) {
      body['parameters'] = payload.parameters ?? null;
    }
    return this.http
      .patch<ServiceTypeDto>(`${this.base}/businesses/${businessId}/service-types/${id}`, body)
      .pipe(
        map(toServiceType),
        catchError((error) => throwError(() => toApiError(error))),
      );
  }
}

function toServiceType(row: ServiceTypeDto): ServiceType {
  return {
    id: row.id,
    businessId: row.businessId,
    code: row.code,
    name: row.name,
    category: row.category ?? undefined,
    description: row.description ?? undefined,
    status: row.status,
    price: row.salePrice == null ? undefined : Number(row.salePrice),
    parameters: row.parameters ?? undefined,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

function decimal2(value: number): string {
  return Number(value).toFixed(2);
}
