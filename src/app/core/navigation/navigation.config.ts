/**
 * Árbol único de navegación del sidenav.
 *
 * Se filtra por PermissionService; no duplicar menús por rol. La lista
 * principal se agrupa en secciones con encabezado (`NAVIGATION_SECTIONS`):
 * General, Operación, Inventario, Mantenimiento y Configuración. Una sección
 * sin ítems permitidos no se pinta. Los módulos que hoy son placeholder
 * (Documentos, Notificaciones, Reportes y los dos portales) van al grupo
 * plegable "Próximamente" para no mostrar controles inoperantes en la lista
 * principal. "Plan del producto" no aparece en el menú, pero su ruta sigue
 * existiendo. "Configuración" agrupa módulos reales (Usuarios, Roles y permisos); no hay
 * página de configuración hasta su primera funcionalidad (SETTINGS_SPEC.md).
 *
 * El orden también decide la ruta de aterrizaje (`permissionGuard`,
 * `guestGuard`): la fija `permissions/permission.guard.spec.ts`. Todos los
 * roles internos tienen Inicio, que sigue primero.
 */
import { FleetPermission } from '../permissions/permissions';
import { APP_ROUTES } from './routes';
import { NavigationItem, NavigationSection } from './navigation.types';

export const NAVIGATION_SECTIONS: readonly NavigationSection[] = [
  { id: 'general', label: 'General' },
  { id: 'operation', label: 'Operación' },
  { id: 'inventory', label: 'Inventario' },
  { id: 'maintenance', label: 'Mantenimiento' },
  { id: 'settings', label: 'Configuración' },
];

export const NAVIGATION_CONFIG: readonly NavigationItem[] = [
  {
    id: 'dashboard',
    label: 'Inicio',
    route: APP_ROUTES.dashboard,
    group: 'primary',
    section: 'general',
    icon: 'home',
    permissions: [FleetPermission.NavDashboard],
  },
  {
    id: 'customers',
    label: 'Clientes',
    route: APP_ROUTES.customers,
    group: 'primary',
    section: 'operation',
    icon: 'group',
    permissions: [FleetPermission.NavCustomers],
  },
  {
    id: 'vehicles',
    label: 'Vehículos',
    route: APP_ROUTES.vehicles,
    group: 'primary',
    section: 'operation',
    icon: 'directions_car',
    permissions: [FleetPermission.NavVehicles],
  },
  {
    id: 'fleets',
    label: 'Flotas',
    route: APP_ROUTES.fleets,
    group: 'primary',
    section: 'operation',
    icon: 'local_shipping',
    permissions: [FleetPermission.NavFleets],
  },
  {
    id: 'orders',
    label: 'Órdenes',
    route: APP_ROUTES.orders,
    group: 'primary',
    section: 'operation',
    icon: 'assignment',
    permissions: [FleetPermission.NavOrders],
  },
  {
    id: 'sales',
    label: 'Ventas',
    route: APP_ROUTES.sales,
    group: 'primary',
    section: 'operation',
    icon: 'point_of_sale',
    permissions: [FleetPermission.NavSales],
  },
  {
    id: 'service-catalog',
    label: 'Servicios',
    route: APP_ROUTES.serviceCatalog,
    group: 'primary',
    section: 'operation',
    icon: 'build',
    permissions: [FleetPermission.NavServiceCatalog],
  },
  {
    id: 'inventory',
    label: 'Inventario',
    route: APP_ROUTES.inventory,
    group: 'primary',
    section: 'inventory',
    icon: 'inventory_2',
    permissions: [FleetPermission.NavInventory],
  },
  {
    id: 'maintenance',
    label: 'Mantenimiento',
    route: APP_ROUTES.maintenance,
    group: 'primary',
    section: 'maintenance',
    icon: 'engineering',
    permissions: [FleetPermission.NavMaintenance],
  },
  {
    id: 'users',
    label: 'Usuarios',
    route: APP_ROUTES.users,
    group: 'primary',
    section: 'settings',
    icon: 'manage_accounts',
    permissions: [FleetPermission.NavUsers],
  },
  {
    id: 'roles',
    label: 'Roles y permisos',
    route: APP_ROUTES.roles,
    group: 'primary',
    section: 'settings',
    icon: 'policy',
    permissions: [FleetPermission.NavRoles],
  },
  {
    id: 'documents',
    label: 'Documentos',
    route: APP_ROUTES.documents,
    group: 'upcoming',
    icon: 'description',
    permissions: [FleetPermission.NavDocuments],
  },
  {
    id: 'notifications',
    label: 'Notificaciones',
    route: APP_ROUTES.notifications,
    group: 'upcoming',
    icon: 'notifications',
    permissions: [FleetPermission.NavNotifications],
  },
  {
    id: 'reports',
    label: 'Reportes',
    route: APP_ROUTES.reports,
    group: 'upcoming',
    icon: 'bar_chart',
    permissions: [FleetPermission.NavReports],
  },
  {
    id: 'portal-customer',
    label: 'Portal particular',
    route: APP_ROUTES.portalCustomer,
    group: 'upcoming',
    icon: 'person',
    permissions: [FleetPermission.NavPortalCustomer],
  },
  {
    id: 'portal-fleet',
    label: 'Portal empresa',
    route: APP_ROUTES.portalFleet,
    group: 'upcoming',
    icon: 'business',
    permissions: [FleetPermission.NavPortalFleet],
  },
];
