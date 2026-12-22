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
  { prefix: 'maintenance.', nav: FleetPermission.NavMaintenance },
  { prefix: 'inventory.', nav: FleetPermission.NavInventory },
  { prefix: 'suppliers.', nav: FleetPermission.NavSuppliers },
  { prefix: 'loyalty.', nav: FleetPermission.NavLoyalty },
  { prefix: 'sales.', nav: FleetPermission.NavSales },
  { prefix: 'users.', nav: FleetPermission.NavUsers },
  { prefix: 'roles.', nav: FleetPermission.NavRoles },
];

/** Permiso (nav o dominio) → módulo de negocio KONTI. */
const PERMISSION_TO_MODULE: ReadonlyArray<{ prefix: string; module: string }> = [
  { prefix: 'nav.customers', module: 'customers' },
  { prefix: 'customers.', module: 'customers' },
  { prefix: 'nav.vehicles', module: 'vehicles' },
  { prefix: 'vehicles.', module: 'vehicles' },
  { prefix: 'nav.fleets', module: 'fleets' },
  { prefix: 'fleets.', module: 'fleets' },
  { prefix: 'nav.orders', module: 'orders' },
  { prefix: 'orders.', module: 'orders' },
  { prefix: 'nav.service-catalog', module: 'service_catalog' },
  { prefix: 'service_catalog.', module: 'service_catalog' },
  { prefix: 'nav.maintenance', module: 'maintenance' },
  { prefix: 'maintenance.', module: 'maintenance' },
  { prefix: 'nav.inventory', module: 'inventory' },
  { prefix: 'inventory.', module: 'inventory' },
  { prefix: 'nav.suppliers', module: 'suppliers' },
  { prefix: 'suppliers.', module: 'suppliers' },
  { prefix: 'nav.sales', module: 'sales' },
  { prefix: 'sales.', module: 'sales' },
  { prefix: 'nav.loyalty', module: 'loyalty' },
  { prefix: 'loyalty.', module: 'loyalty' },
  { prefix: 'nav.branding', module: 'branding' },
  { prefix: 'settings.branding', module: 'branding' },
  { prefix: 'nav.users', module: 'users_roles' },
  { prefix: 'users.', module: 'users_roles' },
  { prefix: 'nav.roles', module: 'users_roles' },
  { prefix: 'roles.', module: 'users_roles' },
];

function moduleForPermission(code: string): string | null {
  for (const entry of PERMISSION_TO_MODULE) {
    if (code === entry.prefix || code.startsWith(entry.prefix)) {
      return entry.module;
    }
  }
  return null;
}

@Injectable({ providedIn: 'root' })
export class PermissionService {
  private readonly auth = inject(AuthService);
  private readonly roleRepo = inject(ROLE_REPOSITORY, { optional: true });
  private readonly catalog = signal<readonly Role[]>([]);

  readonly enabledModules = computed<readonly string[] | null>(
    () => this.auth.business()?.enabledModules ?? null,
  );

  readonly permissions = computed<readonly FleetPermission[]>(() => {
    const user = this.auth.user();
    const enabled = this.enabledModules();
    const enabledSet = enabled ? new Set(enabled) : null;
    const set = new Set<FleetPermission>();
    for (const role of user?.roleCodes ?? []) {
      for (const permission of this.codesFor(role)) {
        if (enabledSet) {
          const mod = moduleForPermission(permission);
          if (mod !== null && !enabledSet.has(mod)) {
            continue;
          }
        }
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

  isModuleEnabled(moduleCode: string): boolean {
    const enabled = this.enabledModules();
    if (!enabled) {
      return true;
    }
    return enabled.includes(moduleCode);
  }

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
