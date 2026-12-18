/**
 * Árbol único de navegación del sidenav.
 *
 * Se filtra por PermissionService; no duplicar menús por rol. La lista
 * principal se agrupa en secciones (`NAVIGATION_SECTIONS`): General, Operación,
 * Inventario y Administración. El sidenav solo lista módulos globales; las
 * secciones internas (p. ej. Productos / Movimientos / Configuración de
 * inventario) viven en el contenido de cada módulo, no aquí.
 *
 * Una sección sin ítems permitidos no se pinta. Los módulos placeholder van al
 * grupo plegable "Próximamente". "Plan del producto" no aparece en el menú.
 *
 * El orden también decide la ruta de aterrizaje (`permissionGuard`,
 * `guestGuard`). Todos los roles internos tienen Inicio, que sigue primero.
 */
import { FleetPermission } from '../permissions/permissions';
import { APP_ROUTES } from './routes';
import { NavigationItem, NavigationSection } from './navigation.types';

export const NAVIGATION_SECTIONS: readonly NavigationSection[] = [
  { id: 'general', label: 'General' },
  { id: 'operation', label: 'Operación' },
  { id: 'inventory', label: 'Inventario' },
  { id: 'settings', label: 'Administración' },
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
    id: 'maintenance',
    label: 'Mantenimiento',
    route: APP_ROUTES.maintenance,
    group: 'primary',
    section: 'operation',
    icon: 'engineering',
    permissions: [FleetPermission.NavMaintenance],
  },
  {
    id: 'loyalty',
    label: 'Fidelización',
    route: APP_ROUTES.loyalty,
    group: 'primary',
    section: 'operation',
    icon: 'loyalty',
    permissions: [FleetPermission.NavLoyalty],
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
    id: 'suppliers',
    label: 'Proveedores',
    route: APP_ROUTES.suppliers,
    group: 'primary',
    section: 'inventory',
    icon: 'local_shipping',
    permissions: [FleetPermission.NavSuppliers],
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
    id: 'branding',
    label: 'Marca',
    route: APP_ROUTES.settingsBranding,
    group: 'primary',
    section: 'settings',
    icon: 'palette',
    permissions: [FleetPermission.SettingsBranding],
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
