/**
 * Tipos del árbol de navegación del shell.
 */
import { FleetPermission } from '../permissions/permissions';

export interface NavigationItem {
  id: string;
  label: string;
  route: string;
  section: string;
  permissions: readonly FleetPermission[];
}
