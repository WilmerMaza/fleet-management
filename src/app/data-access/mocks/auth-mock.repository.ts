/**
 * Auth y usuarios en memoria: login por tenant y CRUD del directorio.
 *
 * La identidad es global; roles y estado en un taller viven en membresías.
 * Las contraseñas no viajan en `User`. Semilla: `demo123`.
 */
import { Injectable } from '@angular/core';
import { delay, Observable, of, throwError } from 'rxjs';
import {
  AuthRepository,
  UserCreatePayload,
  UserUpdatePayload,
} from '../repositories/auth.repository';
import { AuthSession, BusinessSelectionRequiredError, LoginRequest, User } from '../models';
import { mockDb } from './mock-db';
import {
  activeBusinessOptions,
  projectUser,
  upsertMembership,
  usersInBusiness,
} from './mock-tenancy';

const DEMO_PASSWORD = 'demo123';

@Injectable()
export class AuthMockRepository extends AuthRepository {
  login(request: LoginRequest): Observable<AuthSession> {
    const user = mockDb.users.find(
      (item) => item.email.toLowerCase() === request.email.toLowerCase(),
    );
    const expected = user ? (mockDb.userPasswords[user.id] ?? DEMO_PASSWORD) : '';
    if (!user || user.status === 'INACTIVE' || request.password !== expected) {
      return throwError(() => new Error('Credenciales inválidas. Usa admin@fleet.local / demo123'));
    }
    const options = activeBusinessOptions(user.id);
    if (!options.length) {
      return throwError(() => new Error('Esta cuenta no tiene un negocio activo.'));
    }
    if (!request.businessId && options.length > 1) {
      return throwError(() => new BusinessSelectionRequiredError(options));
    }
    const businessId = request.businessId ?? options[0].id;
    if (!options.some((item) => item.id === businessId)) {
      return throwError(() => new Error('No tienes acceso a ese negocio.'));
    }
    return of(this.sessionFor(user.id, businessId)).pipe(delay(250));
  }

  refresh(refreshToken: string): Observable<AuthSession> {
    const parsed = parseMockToken(refreshToken);
    if (!parsed) {
      return throwError(() => new Error('Refresh token inválido'));
    }
    try {
      return of(this.sessionFor(parsed.userId, parsed.businessId)).pipe(delay(150));
    } catch (error) {
      return throwError(() => (error instanceof Error ? error : new Error('Sesión inválida')));
    }
  }

  switchBusiness(userId: string, businessId: string): Observable<AuthSession> {
    try {
      return of(this.sessionFor(userId, businessId)).pipe(delay(120));
    } catch (error) {
      return throwError(() =>
        error instanceof Error ? error : new Error('No se pudo cambiar de negocio.'),
      );
    }
  }

  listUsers(businessId: string): Observable<User[]> {
    return of(
      usersInBusiness(businessId).map((item) => ({ ...item, roleCodes: [...item.roleCodes] })),
    ).pipe(delay(150));
  }

  getUser(businessId: string, id: string): Observable<User> {
    const identity = mockDb.users.find((item) => item.id === id);
    const user = identity ? projectUser(identity, businessId) : null;
    return user
      ? of({ ...user, roleCodes: [...user.roleCodes] }).pipe(delay(80))
      : throwError(() => new Error('Usuario no encontrado'));
  }

  createUser(businessId: string, payload: UserCreatePayload): Observable<User> {
    const email = payload.email.trim().toLowerCase();
    const fullName = payload.fullName.trim();
    const roleCodes = uniqueCodes(payload.roleCodes);
    const password = payload.password;
    if (!email || !fullName || !roleCodes.length) {
      return throwError(() => new Error('Nombre, correo y al menos un rol son obligatorios.'));
    }
    if (!isValidEmail(email)) {
      return throwError(() => new Error('El correo no es válido.'));
    }
    if (password.length < 8) {
      return throwError(() => new Error('La contraseña debe tener al menos 8 caracteres.'));
    }
    if (mockDb.users.some((item) => item.email.toLowerCase() === email)) {
      return throwError(() => new Error('Ya existe un usuario con ese correo.'));
    }
    const stamp = mockDb.stamp();
    const user: User = {
      id: mockDb.id('user'),
      businessId,
      email,
      fullName,
      phone: payload.phone?.trim() || undefined,
      status: 'ACTIVE',
      roleCodes,
      createdAt: stamp,
      updatedAt: stamp,
    };
    mockDb.users.unshift(user);
    mockDb.userPasswords[user.id] = password;
    upsertMembership(user.id, businessId, roleCodes, 'ACTIVE');
    return of({ ...user, roleCodes: [...user.roleCodes] }).pipe(delay(180));
  }

  updateUser(businessId: string, id: string, payload: UserUpdatePayload): Observable<User> {
    const index = mockDb.users.findIndex((item) => item.id === id);
    if (index < 0) {
      return throwError(() => new Error('Usuario no encontrado'));
    }
    const currentIdentity = mockDb.users[index];
    const current = projectUser(currentIdentity, businessId);
    if (!current) {
      return throwError(() => new Error('Usuario no encontrado'));
    }
    const email = payload.email?.trim().toLowerCase() ?? current.email;
    const fullName = payload.fullName?.trim() ?? current.fullName;
    const roleCodes = payload.roleCodes ? uniqueCodes(payload.roleCodes) : [...current.roleCodes];
    const status = payload.status ?? current.status;
    if (!email || !fullName || !roleCodes.length) {
      return throwError(() => new Error('Nombre, correo y al menos un rol son obligatorios.'));
    }
    if (!isValidEmail(email)) {
      return throwError(() => new Error('El correo no es válido.'));
    }
    if (mockDb.users.some((item) => item.email.toLowerCase() === email && item.id !== id)) {
      return throwError(() => new Error('Ya existe un usuario con ese correo.'));
    }
    if (payload.password != null && payload.password.length > 0 && payload.password.length < 8) {
      return throwError(() => new Error('La contraseña debe tener al menos 8 caracteres.'));
    }
    const lock = this.adminLockError(businessId, current, roleCodes, status);
    if (lock) {
      return throwError(() => new Error(lock));
    }
    const nextIdentity: User = {
      ...currentIdentity,
      email,
      fullName,
      phone:
        payload.phone === undefined ? currentIdentity.phone : payload.phone?.trim() || undefined,
      updatedAt: mockDb.stamp(),
    };
    mockDb.users[index] = nextIdentity;
    upsertMembership(id, businessId, roleCodes, status);
    if (payload.password) {
      mockDb.userPasswords[id] = payload.password;
    }
    const projected = projectUser(nextIdentity, businessId)!;
    return of({ ...projected, roleCodes: [...projected.roleCodes] }).pipe(delay(180));
  }

  private sessionFor(userId: string, businessId: string): AuthSession {
    const identity = mockDb.users.find((item) => item.id === userId);
    const user = identity ? projectUser(identity, businessId) : null;
    const business = mockDb.businessById(businessId);
    if (
      !identity ||
      identity.status === 'INACTIVE' ||
      !user ||
      user.status !== 'ACTIVE' ||
      !business
    ) {
      throw new Error('No tienes acceso a ese negocio.');
    }
    return {
      accessToken: mockToken('access', userId, businessId),
      refreshToken: mockToken('refresh', userId, businessId),
      user: { ...user, roleCodes: [...user.roleCodes] },
      business,
      availableBusinesses: activeBusinessOptions(userId),
    };
  }

  private adminLockError(
    businessId: string,
    current: User,
    nextRoles: readonly string[],
    nextStatus: User['status'],
  ): string | null {
    const wasAdmin = current.roleCodes.includes('ADMIN') && current.status === 'ACTIVE';
    const staysAdmin = nextRoles.includes('ADMIN') && nextStatus === 'ACTIVE';
    if (!wasAdmin || staysAdmin) {
      return null;
    }
    const others = usersInBusiness(businessId).some(
      (item) =>
        item.id !== current.id && item.status === 'ACTIVE' && item.roleCodes.includes('ADMIN'),
    );
    if (!others) {
      return 'Debe quedar al menos un administrador activo.';
    }
    return null;
  }
}

function uniqueCodes(codes: readonly string[]): string[] {
  return [...new Set(codes.map((code) => code.trim()).filter(Boolean))];
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function mockToken(kind: 'access' | 'refresh', userId: string, businessId: string): string {
  return `mock-${kind}:${userId}:${businessId}`;
}

function parseMockToken(token: string): { userId: string; businessId: string } | null {
  const match = /^mock-(?:access|refresh):([^:]+):(.+)$/.exec(token);
  if (!match) {
    return null;
  }
  return { userId: match[1], businessId: match[2] };
}
