/**
 * Roles del negocio contra el API Nest (contrato 18): listado, detalle, alta,
 * edición (PATCH) y eliminación de roles personalizados.
 */
import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, map, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { toApiError } from '../../core/http/api-error';
import { Role } from '../models';
import {
  RoleCreatePayload,
  RoleRepository,
  RoleUpdatePayload,
} from '../repositories/role.repository';

interface RoleDto {
  id: string;
  businessId: string;
  code: string;
  name: string;
  description?: string | null;
  isSystem: boolean;
  permissionCodes: string[];
  createdAt: string;
  updatedAt: string;
}

@Injectable()
export class RoleHttpRepository extends RoleRepository {
  private readonly http = inject(HttpClient);
  private readonly base = environment.apiBaseUrl;

  list(businessId: string): Observable<Role[]> {
    return this.http.get<{ data: RoleDto[] }>(`${this.base}/businesses/${businessId}/roles`).pipe(
      map((body) => (body.data ?? []).map(normalizeRole)),
      catchError((error) => throwError(() => toApiError(error))),
    );
  }

  getById(businessId: string, id: string): Observable<Role> {
    return this.http
      .get<{ data: RoleDto }>(`${this.base}/businesses/${businessId}/roles/${id}`)
      .pipe(
        map((body) => normalizeRole(body.data)),
        catchError((error) => throwError(() => toApiError(error))),
      );
  }

  create(businessId: string, payload: RoleCreatePayload): Observable<Role> {
    return this.http
      .post<{ data: RoleDto }>(`${this.base}/businesses/${businessId}/roles`, {
        name: payload.name,
        code: payload.code,
        description: payload.description,
        permissionCodes: [...payload.permissionCodes],
      })
      .pipe(
        map((body) => normalizeRole(body.data)),
        catchError((error) => throwError(() => toApiError(error))),
      );
  }

  update(businessId: string, id: string, payload: RoleUpdatePayload): Observable<Role> {
    const body: Record<string, unknown> = {};
    if (payload.name !== undefined) {
      body['name'] = payload.name;
    }
    if (payload.description !== undefined) {
      body['description'] = payload.description;
    }
    if (payload.permissionCodes) {
      body['permissionCodes'] = [...payload.permissionCodes];
    }
    return this.http
      .patch<{ data: RoleDto }>(`${this.base}/businesses/${businessId}/roles/${id}`, body)
      .pipe(
        map((res) => normalizeRole(res.data)),
        catchError((error) => throwError(() => toApiError(error))),
      );
  }

  delete(businessId: string, id: string): Observable<void> {
    return this.http
      .delete<void>(`${this.base}/businesses/${businessId}/roles/${id}`)
      .pipe(catchError((error) => throwError(() => toApiError(error))));
  }
}

function normalizeRole(dto: RoleDto): Role {
  return {
    id: dto.id,
    businessId: dto.businessId,
    code: dto.code,
    name: dto.name,
    description: dto.description ?? undefined,
    isSystem: dto.isSystem,
    permissionCodes: [...dto.permissionCodes],
    createdAt: dto.createdAt,
    updatedAt: dto.updatedAt,
  };
}
