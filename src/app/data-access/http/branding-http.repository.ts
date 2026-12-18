/**
 * Marca blanca contra Nest (contrato 27-branding).
 */
import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { toApiError } from '../../core/http/api-error';
import {
  BrandAssetKind,
  BusinessBranding,
  UpdateBusinessBrandingPayload,
} from '../models/branding.model';
import { BrandingRepository } from '../repositories/branding.repository';

@Injectable()
export class BrandingHttpRepository extends BrandingRepository {
  private readonly http = inject(HttpClient);
  private readonly base = environment.apiBaseUrl;

  get(businessId: string): Observable<BusinessBranding> {
    return this.http
      .get<BusinessBranding>(this.url(businessId))
      .pipe(catchError((error) => throwError(() => toApiError(error))));
  }

  update(businessId: string, payload: UpdateBusinessBrandingPayload): Observable<BusinessBranding> {
    return this.http
      .put<BusinessBranding>(this.url(businessId), payload)
      .pipe(catchError((error) => throwError(() => toApiError(error))));
  }

  reset(businessId: string): Observable<BusinessBranding> {
    return this.http
      .delete<BusinessBranding>(this.url(businessId))
      .pipe(catchError((error) => throwError(() => toApiError(error))));
  }

  uploadAsset(businessId: string, kind: BrandAssetKind, file: File): Observable<BusinessBranding> {
    const body = new FormData();
    body.append('file', file);
    return this.http
      .put<BusinessBranding>(`${this.url(businessId)}/assets/${kind}`, body)
      .pipe(catchError((error) => throwError(() => toApiError(error))));
  }

  removeAsset(businessId: string, kind: BrandAssetKind): Observable<BusinessBranding> {
    return this.http
      .delete<BusinessBranding>(`${this.url(businessId)}/assets/${kind}`)
      .pipe(catchError((error) => throwError(() => toApiError(error))));
  }

  private url(businessId: string): string {
    return `${this.base}/businesses/${businessId}/branding`;
  }
}
