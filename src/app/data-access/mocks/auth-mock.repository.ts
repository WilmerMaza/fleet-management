import { Injectable } from '@angular/core';
import { delay, Observable, of, throwError } from 'rxjs';
import { AuthRepository } from '../repositories/auth.repository';
import { AuthSession, LoginRequest, User } from '../models';
import { mockDb } from './mock-db';

@Injectable()
export class AuthMockRepository extends AuthRepository {
  login(request: LoginRequest): Observable<AuthSession> {
    const user = mockDb.users.find(
      (u) => u.email.toLowerCase() === request.email.toLowerCase() && u.status === 'ACTIVE',
    );
    if (!user || request.password !== 'demo123') {
      return throwError(() => new Error('Credenciales inválidas. Usa admin@fleet.local / demo123'));
    }
    const session: AuthSession = {
      accessToken: 'mock-access-token',
      refreshToken: 'mock-refresh-token',
      user,
      business: mockDb.business,
    };
    return of(session).pipe(delay(250));
  }

  refresh(refreshToken: string): Observable<AuthSession> {
    if (!refreshToken) {
      return throwError(() => new Error('Refresh token inválido'));
    }
    const user = mockDb.users[0];
    return of({
      accessToken: 'mock-access-token-refreshed',
      refreshToken,
      user,
      business: mockDb.business,
    }).pipe(delay(150));
  }

  listUsers(businessId: string): Observable<User[]> {
    return of(mockDb.users.filter((u) => u.businessId === businessId)).pipe(delay(150));
  }
}
