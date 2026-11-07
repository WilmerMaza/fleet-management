/**
 * Contrato de roles y permisos del negocio.
 *
 * El mock persiste `permissionCodes`. HTTP llegará con la misma firma.
 */
import { Observable } from 'rxjs';
import { Role } from '../models';

export type RoleCreatePayload = {
  readonly name: string;
  readonly code: string;
  readonly description?: string;
  readonly permissionCodes: readonly string[];
};

export type RoleUpdatePayload = {
  readonly name?: string;
  readonly description?: string | null;
  readonly permissionCodes?: readonly string[];
};

export abstract class RoleRepository {
  abstract list(businessId: string): Observable<Role[]>;
  abstract getById(businessId: string, id: string): Observable<Role>;
  abstract create(businessId: string, payload: RoleCreatePayload): Observable<Role>;
  abstract update(businessId: string, id: string, payload: RoleUpdatePayload): Observable<Role>;
  abstract delete(businessId: string, id: string): Observable<void>;
}
