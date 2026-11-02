/**
 * Estructura preparada de la futura sección Configuración.
 *
 * Fuente única de subsecciones (`SETTINGS_SECTIONS`), filtrada por permisos
 * igual que `NAVIGATION_CONFIG`. Hoy está vacía a propósito: según
 * SETTINGS_SPEC.md (A1, A2) y DECISIONS.md n.º 3 = A no se crea ruta,
 * permiso, entrada de menú ni página hasta que exista la primera subsección
 * real (contrato + modelo + repositorio + permiso + tarea completa).
 *
 * Al añadir la primera subsección:
 * 1. Registrar aquí su `id`, `label`, `route` (`/app/settings/<id>`) y permisos.
 * 2. Crear la ruta hija con `permissionGuard` y `breadcrumbData(...)`; `/app/settings`
 *    redirige a `firstAllowedSettingsSection`.
 * 3. Añadir `NavSettings` y la entrada de menú al final de la lista principal.
 * 4. Navegación secundaria solo con ≥ 2 subsecciones visibles (`visibleSettingsSections`).
 *
 * Relacionados: design-system/screens/settings/SETTINGS_SPEC.md,
 * core/navigation/navigation.config.ts.
 */
import { FleetPermission } from '../../core/permissions/permissions';

export interface SettingsSection {
  readonly id: string;
  readonly label: string;
  readonly route: string;
  /** Permisos de lectura; la subsección se muestra con cualquiera de ellos. */
  readonly permissions: readonly FleetPermission[];
}

export const SETTINGS_SECTIONS: readonly SettingsSection[] = [];

/** Umbral a partir del cual se muestra la navegación secundaria (SETTINGS_SPEC.md A5). */
export const SETTINGS_SECONDARY_NAV_MIN_SECTIONS = 2;

export function visibleSettingsSections(
  canAccess: (permissions: readonly FleetPermission[]) => boolean,
): SettingsSection[] {
  return SETTINGS_SECTIONS.filter((section) => canAccess(section.permissions));
}

export function firstAllowedSettingsSection(
  canAccess: (permissions: readonly FleetPermission[]) => boolean,
): SettingsSection | null {
  return visibleSettingsSections(canAccess)[0] ?? null;
}
