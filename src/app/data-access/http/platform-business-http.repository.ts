/**
 * Empresas de plataforma vía Nest (`/admin/businesses`).
 */
import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, map, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { toApiError } from '../../core/http/api-error';
import {
  BusinessModuleOverrideChange,
  CreatePlatformBusinessPayload,
  CreatePlatformBusinessResult,
  PlatformBusiness,
  PlatformBusinessDetail,
  PlatformBusinessMember,
  PlatformInvitation,
  PlatformInvitationCreated,
  PlatformPlansCatalogResponse,
  UpdatePlatformBusinessPayload,
} from '../models';
import { PlatformBusinessRepository } from '../repositories/platform-business.repository';

@Injectable()
export class PlatformBusinessHttpRepository extends PlatformBusinessRepository {
  private readonly http = inject(HttpClient);
  private readonly base = environment.apiBaseUrl;

  list(): Observable<PlatformBusiness[]> {
    return this.http.get<{ data: PlatformBusiness[] }>(`${this.base}/admin/businesses`).pipe(
      map((body) => body.data ?? []),
      catchError((error) => throwError(() => toApiError(error))),
    );
  }

  listPlans(): Observable<PlatformPlansCatalogResponse> {
    return this.http
      .get<PlatformPlansCatalogResponse>(`${this.base}/admin/plans`)
      .pipe(catchError((error) => throwError(() => toApiError(error))));
  }

  getById(id: string): Observable<PlatformBusinessDetail> {
    return this.http
      .get<PlatformBusinessDetail>(`${this.base}/admin/businesses/${id}`)
      .pipe(catchError((error) => throwError(() => toApiError(error))));
  }

  create(payload: CreatePlatformBusinessPayload): Observable<CreatePlatformBusinessResult> {
    return this.http
      .post<CreatePlatformBusinessResult>(`${this.base}/admin/businesses`, payload)
      .pipe(catchError((error) => throwError(() => toApiError(error))));
  }

  update(id: string, payload: UpdatePlatformBusinessPayload): Observable<PlatformBusinessDetail> {
    return this.http
      .patch<PlatformBusinessDetail>(`${this.base}/admin/businesses/${id}`, payload)
      .pipe(catchError((error) => throwError(() => toApiError(error))));
  }

  updatePlan(id: string, planCode: string): Observable<PlatformBusinessDetail> {
    return this.http
      .patch<PlatformBusinessDetail>(`${this.base}/admin/businesses/${id}/plan`, { planCode })
      .pipe(catchError((error) => throwError(() => toApiError(error))));
  }

  updateModules(
    id: string,
    overrides: BusinessModuleOverrideChange[],
  ): Observable<PlatformBusinessDetail> {
    return this.http
      .put<PlatformBusinessDetail>(`${this.base}/admin/businesses/${id}/modules`, { overrides })
      .pipe(catchError((error) => throwError(() => toApiError(error))));
  }

  listMembers(businessId: string): Observable<PlatformBusinessMember[]> {
    return this.http
      .get<{ data: PlatformBusinessMember[] }>(
        `${this.base}/admin/businesses/${businessId}/members`,
      )
      .pipe(
        map((body) => body.data ?? []),
        catchError((error) => throwError(() => toApiError(error))),
      );
  }

  listInvitations(businessId: string): Observable<PlatformInvitation[]> {
    return this.http
      .get<{ data: PlatformInvitation[] }>(
        `${this.base}/admin/businesses/${businessId}/invitations`,
      )
      .pipe(
        map((body) => body.data ?? []),
        catchError((error) => throwError(() => toApiError(error))),
      );
  }

  createInvitation(
    businessId: string,
    email: string,
    roleCode: string,
  ): Observable<PlatformInvitationCreated> {
    return this.http
      .post<PlatformInvitationCreated>(`${this.base}/admin/businesses/${businessId}/invitations`, {
        email,
        roleCode,
      })
      .pipe(catchError((error) => throwError(() => toApiError(error))));
  }
}
