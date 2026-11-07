/**
 * Roles en memoria: semilla de sistema + alta/edición de roles propios.
 *
 * No borra roles de sistema ni roles asignados a un usuario.
 */
import { Injectable } from '@angular/core';
import { delay, Observable, of, throwError } from 'rxjs';
import { Role } from '../models';
import {
  RoleCreatePayload,
  RoleRepository,
  RoleUpdatePayload,
} from '../repositories/role.repository';
import { mockDb } from './mock-db';
import { buildSystemRoles } from './role-seed';

@Injectable()
export class RoleMockRepository extends RoleRepository {
  list(businessId: string): Observable<Role[]> {
    this.ensureSeed(businessId);
    return of(
      mockDb.roles
        .filter((role) => role.businessId === businessId)
        .map((role) => ({ ...role, permissionCodes: [...role.permissionCodes] })),
    ).pipe(delay(150));
  }

  getById(businessId: string, id: string): Observable<Role> {
    this.ensureSeed(businessId);
    const role = mockDb.roles.find((item) => item.businessId === businessId && item.id === id);
    return role
      ? of({ ...role, permissionCodes: [...role.permissionCodes] }).pipe(delay(80))
      : throwError(() => new Error('Rol no encontrado'));
  }

  create(businessId: string, payload: RoleCreatePayload): Observable<Role> {
    this.ensureSeed(businessId);
    const code = payload.code.trim().toUpperCase();
    if (!code || !payload.name.trim()) {
      return throwError(() => new Error('El nombre y el código son obligatorios.'));
    }
    if (mockDb.roles.some((role) => role.businessId === businessId && role.code === code)) {
      return throwError(() => new Error(`Ya existe un rol con el código ${code}.`));
    }
    const stamp = mockDb.stamp();
    const role: Role = {
      id: mockDb.id('role'),
      businessId,
      code,
      name: payload.name.trim(),
      description: payload.description?.trim() || undefined,
      isSystem: false,
      permissionCodes: [...payload.permissionCodes],
      createdAt: stamp,
      updatedAt: stamp,
    };
    mockDb.roles.unshift(role);
    return of({ ...role, permissionCodes: [...role.permissionCodes] }).pipe(delay(180));
  }

  update(businessId: string, id: string, payload: RoleUpdatePayload): Observable<Role> {
    this.ensureSeed(businessId);
    const index = mockDb.roles.findIndex(
      (item) => item.businessId === businessId && item.id === id,
    );
    if (index < 0) {
      return throwError(() => new Error('Rol no encontrado'));
    }
    const current = mockDb.roles[index];
    const next: Role = {
      ...current,
      name: payload.name?.trim() || current.name,
      description:
        payload.description === undefined
          ? current.description
          : payload.description?.trim() || undefined,
      permissionCodes: payload.permissionCodes
        ? [...payload.permissionCodes]
        : [...current.permissionCodes],
      updatedAt: mockDb.stamp(),
    };
    mockDb.roles[index] = next;
    return of({ ...next, permissionCodes: [...next.permissionCodes] }).pipe(delay(180));
  }

  delete(businessId: string, id: string): Observable<void> {
    this.ensureSeed(businessId);
    const index = mockDb.roles.findIndex(
      (item) => item.businessId === businessId && item.id === id,
    );
    if (index < 0) {
      return throwError(() => new Error('Rol no encontrado'));
    }
    const role = mockDb.roles[index];
    if (role.isSystem) {
      return throwError(() => new Error('Los roles de sistema no se pueden eliminar.'));
    }
    const assigned = mockDb.memberships.some(
      (item) => item.businessId === businessId && item.roleCodes.includes(role.code),
    );
    if (assigned) {
      return throwError(() => new Error('Hay usuarios con este rol. Quítalo antes de eliminarlo.'));
    }
    mockDb.roles.splice(index, 1);
    return of(undefined).pipe(delay(150));
  }

  private ensureSeed(businessId: string): void {
    if (mockDb.roles.some((role) => role.businessId === businessId)) {
      return;
    }
    mockDb.roles.push(...buildSystemRoles(businessId, mockDb.stamp()));
  }
}
