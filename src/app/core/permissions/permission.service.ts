/**
 * Resolución de permisos a partir de los roles del usuario autenticado.
 *
 * Único punto de verdad para sidenav y permissionGuard.
 */
import { computed, inject, Injectable } from '@angular/core';
import { AuthService } from '../auth/auth.service';
import { FleetPermission } from './permissions';
import { ROLE_PERMISSIONS } from './role-permissions.map';

@Injectable({ providedIn: 'root' })
export class PermissionService {
  private readonly auth = inject(AuthService);

  readonly permissions = computed<readonly FleetPermission[]>(() => {
    const user = this.auth.user();
    if (!user?.roleCodes?.length) {
      return [];
    }
    const set = new Set<FleetPermission>();
    for (const role of user.roleCodes) {
      for (const p of ROLE_PERMISSIONS[role] ?? []) {
        set.add(p);
      }
    }
    return [...set];
  });

  can(permission: FleetPermission | string): boolean {
    return this.permissions().includes(permission as FleetPermission);
  }

  hasAny(required: readonly string[] | undefined): boolean {
    if (!required?.length) {
      return true;
    }
    const granted = this.permissions();
    return required.some((p) => granted.includes(p as FleetPermission));
  }

  hasAll(required: readonly string[] | undefined): boolean {
    if (!required?.length) {
      return true;
    }
    const granted = this.permissions();
    return required.every((p) => granted.includes(p as FleetPermission));
  }
}
