/**
 * Fidelización contra Nest (contrato 26).
 */
import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, map, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { toApiError } from '../../core/http/api-error';
import {
  CreateLoyaltyProgramPayload,
  ListLoyaltyProgramsQuery,
  LoyaltyCard,
  LoyaltyCardLookup,
  LoyaltyEnrollment,
  LoyaltyPassDesign,
  LoyaltyPassDesignPayload,
  LoyaltyPassPreviewRequest,
  LoyaltyProgram,
  LoyaltyProgramPublication,
  LoyaltyProgramStatus,
  LoyaltyPublicationSyncResult,
  LoyaltyPublishResult,
  LoyaltyReward,
  LoyaltyWalletPass,
  LoyaltyWalletProvider,
  LoyaltyWalletStatus,
  RecordLoyaltyVisitResult,
  UpdateLoyaltyProgramPayload,
  VoidLoyaltyVisitResult,
} from '../models/loyalty.model';
import { LoyaltyRepository } from '../repositories/loyalty.repository';

@Injectable()
export class LoyaltyHttpRepository extends LoyaltyRepository {
  private readonly http = inject(HttpClient);
  private readonly base = environment.apiBaseUrl;

  private root(businessId: string): string {
    return `${this.base}/businesses/${businessId}/loyalty`;
  }

  listPrograms(
    businessId: string,
    query: ListLoyaltyProgramsQuery = {},
  ): Observable<LoyaltyProgram[]> {
    let params = new HttpParams();
    if (query.status) params = params.set('status', query.status);
    if (query.search) params = params.set('search', query.search);
    return this.http
      .get<{ data: LoyaltyProgram[] }>(`${this.root(businessId)}/programs`, { params })
      .pipe(
        map((res) => res.data),
        catchError((error) => throwError(() => toApiError(error))),
      );
  }

  getProgram(businessId: string, programId: string): Observable<LoyaltyProgram> {
    return this.http
      .get<LoyaltyProgram>(`${this.root(businessId)}/programs/${programId}`)
      .pipe(catchError((error) => throwError(() => toApiError(error))));
  }

  createProgram(
    businessId: string,
    payload: CreateLoyaltyProgramPayload,
  ): Observable<LoyaltyProgram> {
    return this.http
      .post<LoyaltyProgram>(`${this.root(businessId)}/programs`, payload)
      .pipe(catchError((error) => throwError(() => toApiError(error))));
  }

  updateProgram(
    businessId: string,
    programId: string,
    payload: UpdateLoyaltyProgramPayload,
  ): Observable<LoyaltyProgram> {
    return this.http
      .patch<LoyaltyProgram>(`${this.root(businessId)}/programs/${programId}`, payload)
      .pipe(catchError((error) => throwError(() => toApiError(error))));
  }

  savePassDesign(
    businessId: string,
    programId: string,
    payload: LoyaltyPassDesignPayload,
  ): Observable<LoyaltyPassDesign> {
    return this.http
      .put<LoyaltyPassDesign>(`${this.root(businessId)}/programs/${programId}/pass-design`, payload)
      .pipe(catchError((error) => throwError(() => toApiError(error))));
  }

  previewPassDesign(
    businessId: string,
    programId: string,
    request: LoyaltyPassPreviewRequest,
  ): Observable<string> {
    return this.http
      .post(`${this.root(businessId)}/programs/${programId}/pass-design/preview`, request, {
        responseType: 'text',
      })
      .pipe(catchError((error) => throwError(() => toApiError(error))));
  }

  getPublication(businessId: string, programId: string): Observable<LoyaltyProgramPublication> {
    return this.http
      .get<LoyaltyProgramPublication>(`${this.root(businessId)}/programs/${programId}/publication`)
      .pipe(catchError((error) => throwError(() => toApiError(error))));
  }

  publishPassDesign(
    businessId: string,
    programId: string,
    revision: number,
  ): Observable<LoyaltyPublishResult> {
    return this.http
      .post<LoyaltyPublishResult>(`${this.root(businessId)}/programs/${programId}/publication`, {
        revision,
      })
      .pipe(catchError((error) => throwError(() => toApiError(error))));
  }

  syncPublication(
    businessId: string,
    programId: string,
    includeFailed = false,
  ): Observable<LoyaltyPublicationSyncResult> {
    return this.http
      .post<LoyaltyPublicationSyncResult>(
        `${this.root(businessId)}/programs/${programId}/publication/sync`,
        { includeFailed },
      )
      .pipe(catchError((error) => throwError(() => toApiError(error))));
  }

  uploadStampBackground(
    businessId: string,
    programId: string,
    file: File,
  ): Observable<LoyaltyPassDesign> {
    const body = new FormData();
    body.append('file', file);
    return this.http
      .put<LoyaltyPassDesign>(
        `${this.root(businessId)}/programs/${programId}/pass-design/stamp-background`,
        body,
      )
      .pipe(catchError((error) => throwError(() => toApiError(error))));
  }

  removeStampBackground(businessId: string, programId: string): Observable<LoyaltyPassDesign> {
    return this.http
      .delete<LoyaltyPassDesign>(
        `${this.root(businessId)}/programs/${programId}/pass-design/stamp-background`,
      )
      .pipe(catchError((error) => throwError(() => toApiError(error))));
  }

  changeProgramStatus(
    businessId: string,
    programId: string,
    status: LoyaltyProgramStatus,
  ): Observable<LoyaltyProgram> {
    return this.http
      .post<LoyaltyProgram>(`${this.root(businessId)}/programs/${programId}/status`, {
        status,
      })
      .pipe(catchError((error) => throwError(() => toApiError(error))));
  }

  enroll(
    businessId: string,
    programId: string,
    customerId: string,
    source = 'CABIN',
  ): Observable<LoyaltyEnrollment> {
    return this.http
      .post<LoyaltyEnrollment>(`${this.root(businessId)}/programs/${programId}/enrollments`, {
        customerId,
        source,
      })
      .pipe(catchError((error) => throwError(() => toApiError(error))));
  }

  listCustomerEnrollments(businessId: string, customerId: string): Observable<LoyaltyEnrollment[]> {
    return this.http
      .get<{ data: LoyaltyEnrollment[] }>(
        `${this.root(businessId)}/customers/${customerId}/enrollments`,
      )
      .pipe(
        map((res) => res.data),
        catchError((error) => throwError(() => toApiError(error))),
      );
  }

  getCard(businessId: string, cardId: string): Observable<LoyaltyCard> {
    return this.http
      .get<LoyaltyCard>(`${this.root(businessId)}/cards/${cardId}`)
      .pipe(catchError((error) => throwError(() => toApiError(error))));
  }

  lookupCardsByDocument(businessId: string, document: string): Observable<LoyaltyCardLookup[]> {
    return this.http
      .get<{ data: LoyaltyCardLookup[] }>(`${this.root(businessId)}/cards`, {
        params: { document },
      })
      .pipe(
        map((res) => res.data),
        catchError((error) => throwError(() => toApiError(error))),
      );
  }

  voidVisit(
    businessId: string,
    visitId: string,
    reason: string,
  ): Observable<VoidLoyaltyVisitResult> {
    return this.http
      .post<VoidLoyaltyVisitResult>(`${this.root(businessId)}/visits/${visitId}/void`, { reason })
      .pipe(catchError((error) => throwError(() => toApiError(error))));
  }

  listRewards(businessId: string, cardId: string): Observable<LoyaltyReward[]> {
    return this.http
      .get<{ data: LoyaltyReward[] }>(`${this.root(businessId)}/cards/${cardId}/rewards`)
      .pipe(
        map((res) => res.data),
        catchError((error) => throwError(() => toApiError(error))),
      );
  }

  recordVisit(
    businessId: string,
    cardId: string,
    idempotencyKey: string,
    source = 'CABIN',
  ): Observable<RecordLoyaltyVisitResult> {
    return this.http
      .post<RecordLoyaltyVisitResult>(`${this.root(businessId)}/cards/${cardId}/visits`, {
        idempotencyKey,
        source,
      })
      .pipe(catchError((error) => throwError(() => toApiError(error))));
  }

  getWalletStatus(businessId: string): Observable<LoyaltyWalletStatus> {
    return this.http
      .get<LoyaltyWalletStatus>(`${this.root(businessId)}/wallet/status`)
      .pipe(catchError((error) => throwError(() => toApiError(error))));
  }

  issueWalletPass(
    businessId: string,
    cardId: string,
    provider: LoyaltyWalletProvider,
  ): Observable<LoyaltyWalletPass> {
    const path = provider === 'APPLE' ? 'apple' : 'google';
    return this.http
      .post<LoyaltyWalletPass>(`${this.root(businessId)}/cards/${cardId}/wallet/${path}`, {})
      .pipe(catchError((error) => throwError(() => toApiError(error))));
  }

  getWalletPassQr(businessId: string, passId: string): Observable<Blob> {
    return this.http
      .get(`${this.root(businessId)}/wallet-passes/${passId}/add-to-wallet-qr`, {
        params: { format: 'svg' },
        responseType: 'blob',
      })
      .pipe(catchError((error) => throwError(() => toApiError(error))));
  }
}
