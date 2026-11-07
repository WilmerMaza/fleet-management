/**
 * Contrato de autenticación y directorio de usuarios del negocio.
 *
 * El mock cubre login y CRUD de usuarios. HTTP llegará con la misma firma.
 * La contraseña no forma parte de `User`.
 */
import { Observable } from 'rxjs';
import { AuthSession, EntityStatus, LoginRequest, User } from '../models';

export type UserCreatePayload = {
  readonly email: string;
  readonly fullName: string;
  readonly phone?: string;
  readonly roleCodes: readonly string[];
  readonly password: string;
};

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
  abstract refresh(refreshToken: string): Observable<AuthSession>;
  abstract switchBusiness(userId: string, businessId: string): Observable<AuthSession>;
  abstract listUsers(businessId: string): Observable<User[]>;
  abstract getUser(businessId: string, id: string): Observable<User>;
  abstract createUser(businessId: string, payload: UserCreatePayload): Observable<User>;
  abstract updateUser(businessId: string, id: string, payload: UserUpdatePayload): Observable<User>;
}
