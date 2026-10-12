/**
 * Árbol único de navegación del sidenav.
 *
 * Se filtra por PermissionService; no duplicar menús por rol.
 */
import { FleetPermission } from '../permissions/permissions';
import { APP_ROUTES } from './routes';
import { NavigationItem } from './navigation.types';

export const NAVIGATION_CONFIG: NavigationItem[] = [
  {
    id: 'dashboard',
    label: 'Dashboard',
    route: APP_ROUTES.dashboard,
    section: 'General',
    permissions: [FleetPermission.NavDashboard],
  },
  {
    id: 'plan',
    label: 'Plan del producto',
    route: APP_ROUTES.plan,
    section: 'General',
    permissions: [FleetPermission.NavPlan],
  },
  {
    id: 'customers',
    label: 'Clientes',
    route: APP_ROUTES.customers,
    section: 'Operación',
    permissions: [FleetPermission.NavCustomers],
  },
  {
    id: 'vehicles',
    label: 'Vehículos',
    route: APP_ROUTES.vehicles,
    section: 'Operación',
    permissions: [FleetPermission.NavVehicles],
  },
  {
    id: 'fleets',
    label: 'Flotas',
    route: APP_ROUTES.fleets,
    section: 'Operación',
    permissions: [FleetPermission.NavFleets],
  },
  {
    id: 'orders',
    label: 'Órdenes',
    route: APP_ROUTES.orders,
    section: 'Operación',
    permissions: [FleetPermission.NavOrders],
  },
  {
    id: 'service-catalog',
    label: 'Catálogo de servicios',
    route: APP_ROUTES.serviceCatalog,
    section: 'Operación',
    permissions: [FleetPermission.NavServiceCatalog],
  },
  {
    id: 'inventory',
    label: 'Inventario',
    route: APP_ROUTES.inventory,
    section: 'Inventario',
    permissions: [FleetPermission.NavInventory],
  },
  {
    id: 'maintenance',
    label: 'Mantenimientos',
    route: APP_ROUTES.maintenance,
    section: 'Mantenimiento',
    permissions: [FleetPermission.NavMaintenance],
  },
  {
    id: 'notifications',
    label: 'Notificaciones',
    route: APP_ROUTES.notifications,
    section: 'Próximamente',
    permissions: [FleetPermission.NavNotifications],
  },
  {
    id: 'documents',
    label: 'Documentos',
    route: APP_ROUTES.documents,
    section: 'Próximamente',
    permissions: [FleetPermission.NavDocuments],
  },
  {
    id: 'reports',
    label: 'Reportes',
    route: APP_ROUTES.reports,
    section: 'Próximamente',
    permissions: [FleetPermission.NavReports],
  },
  {
    id: 'portal-customer',
    label: 'Portal particular',
    route: APP_ROUTES.portalCustomer,
    section: 'Próximamente',
    permissions: [FleetPermission.NavPortalCustomer],
  },
  {
    id: 'portal-fleet',
    label: 'Portal empresa',
    route: APP_ROUTES.portalFleet,
    section: 'Próximamente',
    permissions: [FleetPermission.NavPortalFleet],
  },
  {
    id: 'users',
    label: 'Usuarios',
    route: APP_ROUTES.users,
    section: 'Administración',
    permissions: [FleetPermission.NavUsers],
  },
];
