/**
 * Tipos del árbol de navegación del shell.
 *
 * `group` separa la lista principal del grupo plegable de módulos próximos;
 * `section` agrupa la lista principal bajo encabezados (General, Operación,
 * Inventario, Mantenimiento, Configuración). `icon` es una ligadura de Material Symbols Outlined;
 * el tipo cerrado evita nombres mal escritos que se pintarían como texto.
 *
 * Relacionados: navigation.config.ts, layout/admin-shell.html.
 */
import { FleetPermission } from '../permissions/permissions';

export type NavigationGroup = 'primary' | 'upcoming';

/** Sección con encabezado dentro del grupo principal. */
export type NavigationSectionId =
  'general' | 'operation' | 'inventory' | 'maintenance' | 'settings';

export interface NavigationSection {
  readonly id: NavigationSectionId;
  readonly label: string;
}

export type NavigationIcon =
  | 'home'
  | 'directions_car'
  | 'local_shipping'
  | 'assignment'
  | 'build'
  | 'engineering'
  | 'inventory_2'
  | 'point_of_sale'
  | 'group'
  | 'manage_accounts'
  | 'policy'
  | 'description'
  | 'notifications'
  | 'bar_chart'
  | 'person'
  | 'business';

export interface NavigationItem {
  readonly id: string;
  readonly label: string;
  readonly route: string;
  readonly group: NavigationGroup;
  /** Sección del grupo principal; los ítems de "Próximamente" no llevan. */
  readonly section?: NavigationSectionId;
  readonly icon: NavigationIcon;
  readonly permissions: readonly FleetPermission[];
}
