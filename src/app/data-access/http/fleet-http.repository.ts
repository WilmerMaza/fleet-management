/**
 * Flotas contra el API Nest. customerName y vehicleCount vienen proyectados.
 */
import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, map, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { toApiError } from '../../core/http/api-error';
import { Fleet, FleetSummary, ListQuery, Paginated } from '../models';
import { FleetRepository } from '../repositories/fleet.repository';

interface PageDto<T> {
  data: T[];
  meta: { page: number; pageSize: number; total: number };
}

@Injectable()
export class FleetHttpRepository extends FleetRepository {
  private readonly http = inject(HttpClient);
  private readonly base = environment.apiBaseUrl;

  list(businessId: string, query: ListQuery = {}): Observable<Paginated<Fleet>> {
    let params = new HttpParams();
    if (query.search) {
      params = params.set('search', query.search);
    }
    if (query.customerId) {
      params = params.set('customerId', query.customerId);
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
      .get<PageDto<Fleet>>(`${this.base}/businesses/${businessId}/fleets`, { params })
      .pipe(
        map((page) => ({
          items: page.data,
          total: page.meta.total,
          page: page.meta.page,
          pageSize: page.meta.pageSize,
        })),
        catchError((error) => throwError(() => toApiError(error))),
      );
  }

  getById(businessId: string, id: string): Observable<Fleet> {
    return this.http
      .get<Fleet>(`${this.base}/businesses/${businessId}/fleets/${id}`)
      .pipe(catchError((error) => throwError(() => toApiError(error))));
  }

  create(
    businessId: string,
    payload: Omit<Fleet, 'id' | 'businessId' | 'createdAt' | 'updatedAt'>,
  ): Observable<Fleet> {
    return this.http
      .post<Fleet>(`${this.base}/businesses/${businessId}/fleets`, {
        customerId: payload.customerId,
        name: payload.name,
        description: payload.description ?? null,
        status: payload.status,
      })
      .pipe(catchError((error) => throwError(() => toApiError(error))));
  }

  update(businessId: string, id: string, payload: Partial<Fleet>): Observable<Fleet> {
    const body: Record<string, unknown> = {};
    if (payload.customerId) {
      body['customerId'] = payload.customerId;
    }
    if (payload.name != null) {
      body['name'] = payload.name;
    }
    if ('description' in payload) {
      body['description'] = payload.description ?? null;
    }
    if (payload.status) {
      body['status'] = payload.status;
    }
    return this.http
      .patch<Fleet>(`${this.base}/businesses/${businessId}/fleets/${id}`, body)
      .pipe(catchError((error) => throwError(() => toApiError(error))));
  }

  assignVehicle(businessId: string, fleetId: string, vehicleId: string): Observable<void> {
    return this.http
      .post<void>(
        `${this.base}/businesses/${businessId}/fleets/${fleetId}/vehicles/${vehicleId}/assign`,
        {},
      )
      .pipe(catchError((error) => throwError(() => toApiError(error))));
  }

  unassignVehicle(businessId: string, fleetId: string, vehicleId: string): Observable<void> {
    return this.http
      .post<void>(
        `${this.base}/businesses/${businessId}/fleets/${fleetId}/vehicles/${vehicleId}/unassign`,
        {},
      )
      .pipe(catchError((error) => throwError(() => toApiError(error))));
  }

  getSummary(businessId: string, fleetId: string): Observable<FleetSummary> {
    return this.http
      .get<FleetSummary>(`${this.base}/businesses/${businessId}/fleets/${fleetId}/summary`)
      .pipe(catchError((error) => throwError(() => toApiError(error))));
  }
}
