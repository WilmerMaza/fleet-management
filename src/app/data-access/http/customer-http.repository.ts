/**
 * Clientes del taller contra el API Nest (tenant = Business, no Customer).
 */
import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, map, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { toApiError } from '../../core/http/api-error';
import { Customer, ListQuery, Paginated } from '../models';
import { CustomerRepository } from '../repositories/customer.repository';

interface PageDto<T> {
  data: T[];
  meta: { page: number; pageSize: number; total: number };
}

const OPTIONAL_FIELDS = [
  'lastName',
  'tradeName',
  'contactName',
  'phone',
  'email',
  'address',
  'verificationDigit',
  'municipality',
  'department',
] as const;

@Injectable()
export class CustomerHttpRepository extends CustomerRepository {
  private readonly http = inject(HttpClient);
  private readonly base = environment.apiBaseUrl;

  list(
    businessId: string,
    query: ListQuery & { type?: Customer['type'] } = {},
  ): Observable<Paginated<Customer>> {
    let params = new HttpParams();
    if (query.search) {
      params = params.set('search', query.search);
    }
    if (query.type) {
      params = params.set('type', query.type);
    }
    if (query.status) {
      params = params.set('status', query.status);
    }
    if (query.sortBy) {
      params = params.set('sortBy', query.sortBy);
    }
    if (query.sortDir) {
      params = params.set('sortDir', query.sortDir);
    }
    if (query.page) {
      params = params.set('page', String(query.page));
    }
    if (query.pageSize) {
      params = params.set('pageSize', String(query.pageSize));
    }
    return this.http
      .get<PageDto<Customer>>(`${this.base}/businesses/${businessId}/customers`, { params })
      .pipe(
        map(toPage),
        catchError((error) => throwError(() => toApiError(error))),
      );
  }

  getById(businessId: string, id: string): Observable<Customer> {
    return this.http.get<Customer>(`${this.base}/businesses/${businessId}/customers/${id}`).pipe(
      map(normalizeCustomer),
      catchError((error) => throwError(() => toApiError(error))),
    );
  }

  create(
    businessId: string,
    payload: Omit<Customer, 'id' | 'businessId' | 'createdAt' | 'updatedAt'>,
  ): Observable<Customer> {
    return this.http
      .post<Customer>(`${this.base}/businesses/${businessId}/customers`, compact(payload))
      .pipe(
        map(normalizeCustomer),
        catchError((error) => throwError(() => toApiError(error))),
      );
  }

  update(businessId: string, id: string, payload: Partial<Customer>): Observable<Customer> {
    const body: Record<string, unknown> = {};
    if (payload.status) {
      body['status'] = payload.status;
    }
    for (const key of [
      'documentType',
      'documentNumber',
      'firstName',
      'nit',
      'legalName',
      ...OPTIONAL_FIELDS,
    ] as const) {
      if (key in payload) {
        body[key] = payload[key] ?? null;
      }
    }
    return this.http
      .patch<Customer>(`${this.base}/businesses/${businessId}/customers/${id}`, body)
      .pipe(
        map(normalizeCustomer),
        catchError((error) => throwError(() => toApiError(error))),
      );
  }
}

function toPage(page: PageDto<Customer>): Paginated<Customer> {
  return {
    items: page.data.map(normalizeCustomer),
    total: page.meta.total,
    page: page.meta.page,
    pageSize: page.meta.pageSize,
  };
}

function normalizeCustomer(row: Customer): Customer {
  return {
    ...row,
    documentType: row.documentType ?? undefined,
    documentNumber: row.documentNumber ?? undefined,
    firstName: row.firstName ?? undefined,
    lastName: row.lastName ?? undefined,
    nit: row.nit ?? undefined,
    legalName: row.legalName ?? undefined,
    tradeName: row.tradeName ?? undefined,
    contactName: row.contactName ?? undefined,
    phone: row.phone ?? undefined,
    email: row.email ?? undefined,
    address: row.address ?? undefined,
    verificationDigit: row.verificationDigit ?? undefined,
    municipality: row.municipality ?? undefined,
    department: row.department ?? undefined,
  };
}

function compact(payload: Record<string, unknown>): Record<string, unknown> {
  const body: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(payload)) {
    if (value !== undefined && value !== '') {
      body[key] = value;
    }
  }
  return body;
}
