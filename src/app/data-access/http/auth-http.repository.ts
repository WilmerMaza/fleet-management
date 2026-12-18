/**
 * Auth contra el API Nest. El directorio de usuarios aún no tiene HTTP.
 */
import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, map, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  AccountProfile,
  BusinessInvitation,
  MemberInviteResult,
  NotificationPreferences,
} from '../models';
import {
  AuthSession,
  BusinessBranding,
  EntityStatus,
  GoogleLoginRequest,
  InvitationPreview,
  LoginRequest,
  User,
} from '../models';
import {
  AuthRepository,
  RegisterBusinessPayload,
  UserCreatePayload,
  UserUpdatePayload,
} from '../repositories/auth.repository';
import { toApiError } from '../../core/http/api-error';

interface AuthSessionDto {
  accessToken: string;
  /** Ausente con cookies D4; mocks/legado pueden mandarlo. */
  refreshToken?: string;
  csrfToken?: string;
  user: {
    id: string;
    email: string;
    fullName: string;
    roleCodes: string[];
    businessId: string | null;
    status?: User['status'];
    platformRole?: User['platformRole'];
    hasPassword?: boolean;
  };
  business: {
    id: string;
    name: string;
    status?: string;
    branding?: BusinessBranding;
    enabledModules?: string[];
  } | null;
  availableBusinesses: { id: string; name: string }[];
  onboarding?: {
    businessId: string;
    businessName: string;
    businessStatus: string;
    registrationStatus: string;
  } | null;
}

@Injectable()
export class AuthHttpRepository extends AuthRepository {
  private readonly http = inject(HttpClient);
  private readonly base = environment.apiBaseUrl;

  registerBusiness(payload: RegisterBusinessPayload): Observable<AuthSession> {
    return this.http.post<AuthSessionDto>(`${this.base}/auth/register`, payload).pipe(
      map(toSession),
      catchError((error) => throwError(() => toApiError(error))),
    );
  }

  getOnboardingStatus(): Observable<{
    requestId: string;
    status: string;
    business: {
      id: string;
      name: string;
      legalName: string | null;
      taxId: string | null;
      status: string;
    };
    rejectionReason: string | null;
    submittedAt: string;
    reviewedAt: string | null;
  }> {
    return this.http
      .get<{
        requestId: string;
        status: string;
        business: {
          id: string;
          name: string;
          legalName: string | null;
          taxId: string | null;
          status: string;
        };
        rejectionReason: string | null;
        submittedAt: string;
        reviewedAt: string | null;
      }>(`${this.base}/auth/onboarding/status`)
      .pipe(catchError((error) => throwError(() => toApiError(error))));
  }

  login(request: LoginRequest): Observable<AuthSession> {
    return this.http.post<AuthSessionDto>(`${this.base}/auth/login`, request).pipe(
      map(toSession),
      catchError((error) => throwError(() => toApiError(error))),
    );
  }

  loginWithGoogle(request: GoogleLoginRequest): Observable<AuthSession> {
    return this.http.post<AuthSessionDto>(`${this.base}/auth/google`, request).pipe(
      map(toSession),
      catchError((error) => throwError(() => toApiError(error))),
    );
  }

  refresh(refreshToken?: string): Observable<AuthSession> {
    const body = refreshToken ? { refreshToken } : {};
    return this.http.post<AuthSessionDto>(`${this.base}/auth/refresh`, body).pipe(
      map(toSession),
      catchError((error) => throwError(() => toApiError(error))),
    );
  }

  restore(refreshToken?: string): Observable<AuthSession> {
    const body = refreshToken ? { refreshToken } : {};
    return this.http.post<AuthSessionDto>(`${this.base}/auth/restore`, body).pipe(
      map(toSession),
      catchError((error) => throwError(() => toApiError(error))),
    );
  }

  logout(refreshToken?: string): Observable<void> {
    const body = refreshToken ? { refreshToken } : {};
    return this.http
      .post<void>(`${this.base}/auth/logout`, body)
      .pipe(catchError((error) => throwError(() => toApiError(error))));
  }

  switchBusiness(_userId: string, businessId: string): Observable<AuthSession> {
    return this.http.post<AuthSessionDto>(`${this.base}/auth/switch-business`, { businessId }).pipe(
      map(toSession),
      catchError((error) => throwError(() => toApiError(error))),
    );
  }

  linkGoogle(idToken: string): Observable<{ linked: true }> {
    return this.http
      .post<{ linked: true }>(`${this.base}/auth/link/google`, { idToken })
      .pipe(catchError((error) => throwError(() => toApiError(error))));
  }

  unlinkGoogle(currentPassword: string): Observable<{ unlinked: true }> {
    return this.http
      .post<{ unlinked: true }>(`${this.base}/auth/unlink/google`, { currentPassword })
      .pipe(catchError((error) => throwError(() => toApiError(error))));
  }

  setPassword(password: string, currentPassword?: string): Observable<{ ok: true }> {
    return this.http
      .post<{ ok: true }>(`${this.base}/auth/set-password`, { password, currentPassword })
      .pipe(catchError((error) => throwError(() => toApiError(error))));
  }

  getAccountProfile(): Observable<AccountProfile> {
    return this.http
      .get<AccountProfile>(`${this.base}/auth/me`)
      .pipe(catchError((error) => throwError(() => toApiError(error))));
  }

  updateProfile(fullName: string): Observable<{ fullName: string }> {
    return this.http
      .patch<{ fullName: string }>(`${this.base}/auth/me`, { fullName })
      .pipe(catchError((error) => throwError(() => toApiError(error))));
  }

  updateNotificationPreferences(
    prefs: NotificationPreferences,
  ): Observable<NotificationPreferences> {
    return this.http
      .patch<NotificationPreferences>(`${this.base}/auth/me/notifications`, prefs)
      .pipe(catchError((error) => throwError(() => toApiError(error))));
  }

  validateInvitation(token: string): Observable<InvitationPreview> {
    return this.http
      .get<InvitationPreview>(`${this.base}/auth/invitations/${encodeURIComponent(token)}`)
      .pipe(catchError((error) => throwError(() => toApiError(error))));
  }

  acceptInvitation(token: string): Observable<{
    businessId: string;
    businessName: string;
    roleCode: string;
    session: AuthSession;
  }> {
    return this.http
      .post<{
        businessId: string;
        businessName: string;
        roleCode: string;
        session: AuthSessionDto;
      }>(`${this.base}/auth/invitations/${encodeURIComponent(token)}/accept`, {})
      .pipe(
        map((body) => ({
          businessId: body.businessId,
          businessName: body.businessName,
          roleCode: body.roleCode,
          session: toSession(body.session),
        })),
        catchError((error) => throwError(() => toApiError(error))),
      );
  }

  listUsers(businessId: string): Observable<User[]> {
    return this.http
      .get<
        {
          id: string;
          email: string;
          fullName: string;
          roleCodes: string[];
          status: string;
          joinedAt: string;
        }[]
      >(`${this.base}/businesses/${businessId}/users`)
      .pipe(
        map((rows) => rows.map((row) => toBusinessUser(businessId, row))),
        catchError((error) => throwError(() => toApiError(error))),
      );
  }

  getUser(businessId: string, id: string): Observable<User> {
    return this.http
      .get<{
        id: string;
        email: string;
        fullName: string;
        roleCodes: string[];
        status: string;
        joinedAt: string;
      }>(`${this.base}/businesses/${businessId}/users/${id}`)
      .pipe(
        map((row) => toBusinessUser(businessId, row)),
        catchError((error) => throwError(() => toApiError(error))),
      );
  }

  createUser(businessId: string, payload: UserCreatePayload): Observable<MemberInviteResult> {
    return this.http
      .post<MemberInviteResult>(`${this.base}/businesses/${businessId}/users/invitations`, {
        email: payload.email,
        roleCode: payload.roleCode,
      })
      .pipe(catchError((error) => throwError(() => toApiError(error))));
  }

  listInvitations(businessId: string): Observable<BusinessInvitation[]> {
    return this.http
      .get<BusinessInvitation[]>(`${this.base}/businesses/${businessId}/users/invitations`)
      .pipe(catchError((error) => throwError(() => toApiError(error))));
  }

  resendInvitation(businessId: string, invitationId: string): Observable<MemberInviteResult> {
    return this.http
      .post<{
        invitationId: string;
        email: string;
        expiresAt: string;
        emailSent: boolean;
        emailDeliveryId: string | null;
      }>(`${this.base}/businesses/${businessId}/users/invitations/${invitationId}/resend`, {})
      .pipe(
        map((row) => ({
          invitationId: row.invitationId,
          email: row.email,
          roleCode: '',
          expiresAt: row.expiresAt,
          emailSent: row.emailSent,
          emailDeliveryId: row.emailDeliveryId,
        })),
        catchError((error) => throwError(() => toApiError(error))),
      );
  }

  revokeInvitation(
    businessId: string,
    invitationId: string,
  ): Observable<{ id: string; status: 'REVOKED' }> {
    return this.http
      .post<{ id: string; status: 'REVOKED' }>(
        `${this.base}/businesses/${businessId}/users/invitations/${invitationId}/revoke`,
        {},
      )
      .pipe(catchError((error) => throwError(() => toApiError(error))));
  }

  updateUser(businessId: string, id: string, payload: UserUpdatePayload): Observable<User> {
    const body: Record<string, unknown> = {};
    if (payload.roleCodes) {
      body['roleCodes'] = payload.roleCodes;
    }
    if (payload.status) {
      body['status'] = payload.status === 'INACTIVE' ? 'SUSPENDED' : payload.status;
    }
    return this.http
      .patch<{
        id: string;
        email: string;
        fullName: string;
        roleCodes: string[];
        status: string;
        joinedAt: string;
      }>(`${this.base}/businesses/${businessId}/users/${id}`, body)
      .pipe(
        map((row) => toBusinessUser(businessId, row)),
        catchError((error) => throwError(() => toApiError(error))),
      );
  }
}

type BusinessUserDto = {
  id: string;
  email: string;
  fullName: string;
  roleCodes: string[];
  status: string;
  joinedAt: string;
};

function memberStatusFromApi(status: string): EntityStatus {
  return status === 'SUSPENDED' || status === 'INACTIVE' ? 'INACTIVE' : 'ACTIVE';
}

function toBusinessUser(businessId: string, row: BusinessUserDto): User {
  return {
    id: row.id,
    businessId,
    email: row.email,
    fullName: row.fullName,
    status: memberStatusFromApi(row.status),
    roleCodes: row.roleCodes,
    createdAt: row.joinedAt,
    updatedAt: row.joinedAt,
  };
}

function toSession(dto: AuthSessionDto): AuthSession {
  const now = new Date().toISOString();
  const businessId = dto.user.businessId ?? dto.business?.id ?? '';
  return {
    accessToken: dto.accessToken,
    refreshToken: dto.refreshToken,
    csrfToken: dto.csrfToken,
    user: {
      id: dto.user.id,
      businessId,
      email: dto.user.email,
      fullName: dto.user.fullName,
      status: dto.user.status ?? 'ACTIVE',
      roleCodes: dto.user.roleCodes,
      platformRole: dto.user.platformRole ?? null,
      hasPassword: dto.user.hasPassword,
      createdAt: now,
      updatedAt: now,
    },
    business: dto.business
      ? {
          id: dto.business.id,
          name: dto.business.name,
          status: (dto.business.status as 'ACTIVE' | 'INACTIVE') ?? 'ACTIVE',
          branding: dto.business.branding ?? null,
          enabledModules: dto.business.enabledModules,
          createdAt: now,
          updatedAt: now,
        }
      : dto.onboarding
        ? {
            id: dto.onboarding.businessId,
            name: dto.onboarding.businessName,
            status: 'INACTIVE',
            createdAt: now,
            updatedAt: now,
          }
        : {
            id: '',
            name: 'Plataforma KONTI',
            status: 'ACTIVE',
            createdAt: now,
            updatedAt: now,
          },
    availableBusinesses: dto.availableBusinesses,
    onboarding: dto.onboarding ?? null,
  };
}
