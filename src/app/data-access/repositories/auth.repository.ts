/**
 * Contrato de autenticación y directorio de usuarios del negocio.
 *
 * El mock cubre login y CRUD de usuarios. HTTP llegará con la misma firma.
 * La contraseña no forma parte de `User`.
 */
import { Observable } from 'rxjs';
import {
  AccountProfile,
  BusinessInvitation,
  MemberInvitePayload,
  MemberInviteResult,
  NotificationPreferences,
} from '../models/account.model';
import {
  AuthSession,
  EntityStatus,
  GoogleLoginRequest,
  InvitationPreview,
  LoginRequest,
  User,
} from '../models';

export type RegisterBusinessPayload = {
  readonly email: string;
  readonly password: string;
  readonly fullName: string;
  readonly businessName: string;
  readonly legalName?: string;
  readonly taxId?: string;
  readonly phone?: string;
  readonly address?: string;
};

export type UserCreatePayload = MemberInvitePayload;

export type UserUpdatePayload = {
  readonly email?: string;
  readonly fullName?: string;
  readonly phone?: string | null;
  readonly roleCodes?: readonly string[];
  readonly status?: EntityStatus;
  readonly password?: string;
};

export abstract class AuthRepository {
  abstract login(request: LoginRequest): Observable<AuthSession>;
  abstract registerBusiness(payload: RegisterBusinessPayload): Observable<AuthSession>;
  abstract getOnboardingStatus(): Observable<{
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
  }>;
  abstract loginWithGoogle(request: GoogleLoginRequest): Observable<AuthSession>;
  /** HTTP: cookie; mock: token en argumento. */
  abstract refresh(refreshToken?: string): Observable<AuthSession>;
  /** A3: access sin rotar refresh (HTTP cookie); mock: alias de refresh. */
  abstract restore(refreshToken?: string): Observable<AuthSession>;
  abstract logout(refreshToken?: string): Observable<void>;
  abstract switchBusiness(userId: string, businessId: string): Observable<AuthSession>;
  abstract linkGoogle(idToken: string): Observable<{ linked: true }>;
  abstract unlinkGoogle(currentPassword: string): Observable<{ unlinked: true }>;
  abstract setPassword(password: string, currentPassword?: string): Observable<{ ok: true }>;
  abstract getAccountProfile(): Observable<AccountProfile>;
  abstract updateProfile(fullName: string): Observable<{ fullName: string }>;
  abstract updateNotificationPreferences(
    prefs: NotificationPreferences,
  ): Observable<NotificationPreferences>;
  abstract validateInvitation(token: string): Observable<InvitationPreview>;
  abstract acceptInvitation(token: string): Observable<{
    businessId: string;
    businessName: string;
    roleCode: string;
    session: AuthSession;
  }>;
  abstract listUsers(businessId: string): Observable<User[]>;
  abstract getUser(businessId: string, id: string): Observable<User>;
  abstract createUser(
    businessId: string,
    payload: UserCreatePayload,
  ): Observable<MemberInviteResult>;
  abstract updateUser(businessId: string, id: string, payload: UserUpdatePayload): Observable<User>;
  abstract listInvitations(businessId: string): Observable<BusinessInvitation[]>;
  abstract resendInvitation(
    businessId: string,
    invitationId: string,
  ): Observable<MemberInviteResult>;
  abstract revokeInvitation(
    businessId: string,
    invitationId: string,
  ): Observable<{ id: string; status: 'REVOKED' }>;
}
