/**
 * Portal cliente contra Nest (contrato 13). Usa Bearer portal, no sesión de cabina.
 */
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, map, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { toApiError } from '../../core/http/api-error';
import {
  PortalCompletedService,
  PortalDocumentsResponse,
  PortalMaintenanceRow,
  PortalMileageRow,
  PortalServiceDetail,
  PortalSession,
  PortalSessionResponse,
  PortalVehicleView,
} from '../models/portal.model';
import { PortalRepository } from '../repositories/portal.repository';

@Injectable()
export class PortalHttpRepository extends PortalRepository {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiBaseUrl}/portal`;

  createSession(plate: string, documentNumber: string): Observable<PortalSessionResponse> {
    return this.http
      .post<PortalSessionResponse>(`${this.base}/session`, { plate, documentNumber })
      .pipe(catchError((error) => throwError(() => toApiError(error))));
  }

  selectSession(
    plate: string,
    documentNumber: string,
    businessId: string,
    vehicleId: string,
  ): Observable<PortalSession> {
    return this.http
      .post<PortalSession>(`${this.base}/session/select`, {
        plate,
        documentNumber,
        businessId,
        vehicleId,
      })
      .pipe(catchError((error) => throwError(() => toApiError(error))));
  }

  getVehicle(accessToken: string): Observable<PortalVehicleView> {
    return this.http
      .get<PortalVehicleView>(`${this.base}/me/vehicle`, {
        headers: this.authHeaders(accessToken),
      })
      .pipe(catchError((error) => throwError(() => toApiError(error))));
  }

  listServices(accessToken: string): Observable<PortalCompletedService[]> {
    return this.http
      .get<{ data: PortalCompletedService[] }>(`${this.base}/me/services`, {
        headers: this.authHeaders(accessToken),
      })
      .pipe(
        map((res) => res.data),
        catchError((error) => throwError(() => toApiError(error))),
      );
  }

  getServiceDetail(accessToken: string, orderId: string): Observable<PortalServiceDetail> {
    return this.http
      .get<PortalServiceDetail>(`${this.base}/me/services/${orderId}`, {
        headers: this.authHeaders(accessToken),
      })
      .pipe(catchError((error) => throwError(() => toApiError(error))));
  }

  listMileage(accessToken: string): Observable<PortalMileageRow[]> {
    return this.http
      .get<{ data: PortalMileageRow[] }>(`${this.base}/me/mileage`, {
        headers: this.authHeaders(accessToken),
      })
      .pipe(
        map((res) => res.data),
        catchError((error) => throwError(() => toApiError(error))),
      );
  }

  listMaintenance(accessToken: string): Observable<PortalMaintenanceRow[]> {
    return this.http
      .get<{ data: PortalMaintenanceRow[] }>(`${this.base}/me/maintenance`, {
        headers: this.authHeaders(accessToken),
      })
      .pipe(
        map((res) => res.data),
        catchError((error) => throwError(() => toApiError(error))),
      );
  }

  listDocuments(accessToken: string): Observable<PortalDocumentsResponse> {
    return this.http
      .get<PortalDocumentsResponse>(`${this.base}/me/documents`, {
        headers: this.authHeaders(accessToken),
      })
      .pipe(catchError((error) => throwError(() => toApiError(error))));
  }

  private authHeaders(accessToken: string): HttpHeaders {
    return new HttpHeaders({ Authorization: `Bearer ${accessToken}` });
  }
}
