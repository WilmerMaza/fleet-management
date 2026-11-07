/**
 * Auth contra el API Nest. El directorio de usuarios aún no tiene HTTP.
 */
import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, map, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuthSession, LoginRequest, User } from '../models';
import {
  AuthRepository,
  UserCreatePayload,
  UserUpdatePayload,
} from '../repositories/auth.repository';
import { toApiError } from '../../core/http/api-error';

interface AuthSessionDto {
  accessToken: string;
  refreshToken: string;
  user: {
    id: string;
    email: string;
    fullName: string;
    roleCodes: string[];
    businessId: string;
    status?: User['status'];
  };
  business: { id: string; name: string; status?: string };
  availableBusinesses: { id: string; name: string }[];
}

@Injectable()
export class AuthHttpRepository extends AuthRepository {
  private readonly http = inject(HttpClient);
  private readonly base = environment.apiBaseUrl;

  login(request: LoginRequest): Observable<AuthSession> {
    return this.http.post<AuthSessionDto>(`${this.base}/auth/login`, request).pipe(
      map(toSession),
      catchError((error) => throwError(() => toApiError(error))),
    );
  }

  refresh(refreshToken: string): Observable<AuthSession> {
    return this.http.post<AuthSessionDto>(`${this.base}/auth/refresh`, { refreshToken }).pipe(
      map(toSession),
      catchError((error) => throwError(() => toApiError(error))),
    );
  }

  switchBusiness(_userId: string, businessId: string): Observable<AuthSession> {
    return this.http.post<AuthSessionDto>(`${this.base}/auth/switch-business`, { businessId }).pipe(
      map(toSession),
      catchError((error) => throwError(() => toApiError(error))),
    );
  }

  listUsers(_businessId: string): Observable<User[]> {
    return throwError(() => new Error('El directorio de usuarios aún no está en el API.'));
  }

  getUser(_businessId: string, _id: string): Observable<User> {
    return throwError(() => new Error('El directorio de usuarios aún no está en el API.'));
  }

  createUser(_businessId: string, _payload: UserCreatePayload): Observable<User> {
    return throwError(() => new Error('El directorio de usuarios aún no está en el API.'));
  }

  updateUser(_businessId: string, _id: string, _payload: UserUpdatePayload): Observable<User> {
    return throwError(() => new Error('El directorio de usuarios aún no está en el API.'));
  }
}

function toSession(dto: AuthSessionDto): AuthSession {
  const now = new Date().toISOString();
  return {
    accessToken: dto.accessToken,
    refreshToken: dto.refreshToken,
    user: {
      id: dto.user.id,
      businessId: dto.user.businessId,
      email: dto.user.email,
      fullName: dto.user.fullName,
      status: dto.user.status ?? 'ACTIVE',
      roleCodes: dto.user.roleCodes,
      createdAt: now,
      updatedAt: now,
    },
    business: {
      id: dto.business.id,
      name: dto.business.name,
      status: (dto.business.status as 'ACTIVE' | 'INACTIVE') ?? 'ACTIVE',
      createdAt: now,
      updatedAt: now,
    },
    availableBusinesses: dto.availableBusinesses,
  };
}
