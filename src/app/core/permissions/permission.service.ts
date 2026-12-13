/**
 * Resolución de permisos a partir de los roles del usuario autenticado.
 *
 * Preferencia: `permissionCodes` vivos del catálogo `ROLE_REPOSITORY` (Roles y
 * permisos). Si el API aún no emite `nav.*` (contrato 18), se complementan con
 * el mapa estático `ROLE_PERMISSIONS` y/o se derivan desde permisos de dominio
 * (`customers.read` → `nav.customers`) para que el sidenav no quede vacío.
 */
import { computed, effect, inject, Injectable, signal, untracked } from '@angular/core';
import { Role } from '../../data-access/models';
import { ROLE_REPOSITORY } from '../../data-access/tokens/repositories.tokens';
import { AuthService } from '../auth/auth.service';
import { FleetPermission } from './permissions';
import { ROLE_PERMISSIONS } from './role-permissions.map';

/** Dominio API → entrada de menú (contrato 18: Ver = `nav.<módulo>`). */
const DOMAIN_TO_NAV: ReadonlyArray<{ prefix: string; nav: FleetPermission }> = [
  { prefix: 'customers.', nav: FleetPermission.NavCustomers },
  { prefix: 'vehicles.', nav: FleetPermission.NavVehicles },
  { prefix: 'fleets.', nav: FleetPermission.NavFleets },
  { prefix: 'orders.', nav: FleetPermission.NavOrders },
  { prefix: 'service_catalog.', nav: FleetPermission.NavServiceCatalog },
  { prefix: 'inventory.', nav: FleetPermission.NavInventory },
  { prefix: 'suppliers.', nav: FleetPermission.NavSuppliers },
  { prefix: 'loyalty.', nav: FleetPermission.NavLoyalty },
  { prefix: 'sales.', nav: FleetPermission.NavSales },
  { prefix: 'users.', nav: FleetPermission.NavUsers },
  { prefix: 'roles.', nav: FleetPermission.NavRoles },
];

@Injectable({ providedIn: 'root' })
export class PermissionService {
  private readonly auth = inject(AuthService);
  private readonly roleRepo = inject(ROLE_REPOSITORY, { optional: true });
  private readonly catalog = signal<readonly Role[]>([]);

  readonly permissions = computed<readonly FleetPermission[]>(() => {
    const user = this.auth.user();
    const set = new Set<FleetPermission>();
    for (const role of user?.roleCodes ?? []) {
      for (const permission of this.codesFor(role)) {
        set.add(permission);
      }
    }
    // Consola plataforma: no depende del catálogo de roles del taller.
    if (user?.platformRole === 'SUPER_ADMIN') {
      set.add(FleetPermission.NavPlatformBusinesses);
      set.add(FleetPermission.PlatformBusinessesRead);
      set.add(FleetPermission.PlatformBusinessesWrite);
      set.add(FleetPermission.NavPlatformStrategy);
      set.add(FleetPermission.PlatformStrategyRead);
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
    const fallback = ROLE_PERMISSIONS[role as keyof typeof ROLE_PERMISSIONS] ?? [];
    const live = this.catalog().find((item) => item.code === role);
    if (!live) {
      return fallback;
    }

    const liveCodes = live.permissionCodes as FleetPermission[];
    const hasNav = liveCodes.some((code) => code.startsWith('nav.'));
    if (hasNav) {
      return liveCodes;
    }

    // API Nest actual: permisos de dominio sin `nav.*` → menú + mapa de rol.
    return enrichWithNavPermissions([...new Set([...liveCodes, ...fallback])]);
  }
}

/**
 * Asegura entradas `nav.*` a partir de permisos de dominio cuando el backend
 * aún no las persiste en el rol.
 */
export function enrichWithNavPermissions(
  codes: readonly FleetPermission[],
): readonly FleetPermission[] {
  const set = new Set<FleetPermission>(codes);
  let hasDomain = false;
  for (const { prefix, nav } of DOMAIN_TO_NAV) {
    if (codes.some((code) => code.startsWith(prefix))) {
      set.add(nav);
      hasDomain = true;
    }
  }
  if (hasDomain) {
    set.add(FleetPermission.NavDashboard);
  }
  return [...set];
}
