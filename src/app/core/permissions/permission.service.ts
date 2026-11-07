/**
 * Resolución de permisos a partir de los roles del usuario autenticado.
 *
 * Si el catálogo de `ROLE_REPOSITORY` ya cargó, usa `permissionCodes` vivos
 * (los que se editan en Roles y permisos). Si no, cae al mapa estático
 * `ROLE_PERMISSIONS` para tests y el primer paint.
 */
import { computed, effect, inject, Injectable, signal, untracked } from '@angular/core';
import { Role } from '../../data-access/models';
import { ROLE_REPOSITORY } from '../../data-access/tokens/repositories.tokens';
import { AuthService } from '../auth/auth.service';
import { FleetPermission } from './permissions';
import { ROLE_PERMISSIONS } from './role-permissions.map';

@Injectable({ providedIn: 'root' })
export class PermissionService {
  private readonly auth = inject(AuthService);
  private readonly roleRepo = inject(ROLE_REPOSITORY, { optional: true });
  private readonly catalog = signal<readonly Role[]>([]);

  readonly permissions = computed<readonly FleetPermission[]>(() => {
    const user = this.auth.user();
    if (!user?.roleCodes?.length) {
      return [];
    }
    const set = new Set<FleetPermission>();
    for (const role of user.roleCodes) {
      for (const permission of this.codesFor(role)) {
        set.add(permission);
      }
    }
    return [...set];
  });

  constructor() {
    effect(() => {
      const businessId = this.auth.user()?.businessId;
      if (!businessId) {
        untracked(() => this.catalog.set([]));
        return;
      }
      untracked(() => this.reload(businessId));
    });
  }

  reload(businessId = this.auth.user()?.businessId): void {
    if (!businessId || !this.roleRepo) {
      return;
    }
    this.roleRepo.list(businessId).subscribe({
      next: (roles) => this.catalog.set(roles),
      error: () => this.catalog.set([]),
    });
  }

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

  private codesFor(role: string): readonly FleetPermission[] {
    const live = this.catalog().find((item) => item.code === role);
    if (live) {
      return live.permissionCodes as FleetPermission[];
    }
    return ROLE_PERMISSIONS[role as keyof typeof ROLE_PERMISSIONS] ?? [];
  }
}
