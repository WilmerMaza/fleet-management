/**
 * Programaciones de mantenimiento contra Nest (contrato 11).
 *
 * `evaluate` reevalúa estados; el listado de la UI lo usa al cargar.
 */
import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, map, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { toApiError } from '../../core/http/api-error';
import { MaintenanceSchedule } from '../models';
import { MaintenanceRepository } from '../repositories/maintenance.repository';

@Injectable()
export class MaintenanceHttpRepository extends MaintenanceRepository {
  private readonly http = inject(HttpClient);
  private readonly base = environment.apiBaseUrl;

  list(businessId: string, vehicleId?: string): Observable<MaintenanceSchedule[]> {
    let params = new HttpParams();
    if (vehicleId) {
      params = params.set('vehicleId', vehicleId);
    }
    return this.http
      .get<{ data: MaintenanceSchedule[] }>(
        `${this.base}/businesses/${businessId}/maintenance-schedules`,
        { params },
      )
      .pipe(
        map((res) => res.data),
        catchError((error) => throwError(() => toApiError(error))),
      );
  }

  upsert(
    businessId: string,
    payload: Omit<MaintenanceSchedule, 'id' | 'businessId' | 'createdAt' | 'updatedAt'> & {
      id?: string;
    },
  ): Observable<MaintenanceSchedule> {
    return this.http
      .post<MaintenanceSchedule>(
        `${this.base}/businesses/${businessId}/maintenance-schedules`,
        payload,
      )
      .pipe(catchError((error) => throwError(() => toApiError(error))));
  }

  evaluate(businessId: string): Observable<MaintenanceSchedule[]> {
    return this.http
      .post<{ data: MaintenanceSchedule[] }>(
        `${this.base}/businesses/${businessId}/maintenance-schedules/evaluate`,
        {},
      )
      .pipe(
        map((res) => res.data),
        catchError((error) => throwError(() => toApiError(error))),
      );
  }
}
