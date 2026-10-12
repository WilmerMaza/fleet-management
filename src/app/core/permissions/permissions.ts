/**
 * Catálogo estable de permisos Fleet.
 *
 * Menú, guards y features consultan estas claves. Cuando el backend envíe
 * claims, se sustituye el mapa rol→permisos sin cambiar NAVIGATION_CONFIG.
 */
export const FleetPermission = {
  NavDashboard: 'nav.dashboard',
  NavPlan: 'nav.plan',
  NavCustomers: 'nav.customers',
  NavVehicles: 'nav.vehicles',
  NavFleets: 'nav.fleets',
  NavOrders: 'nav.orders',
  NavServiceCatalog: 'nav.service_catalog',
  NavInventory: 'nav.inventory',
  NavMaintenance: 'nav.maintenance',
  NavNotifications: 'nav.notifications',
  NavDocuments: 'nav.documents',
  NavReports: 'nav.reports',
  NavPortalCustomer: 'nav.portal_customer',
  NavPortalFleet: 'nav.portal_fleet',
  NavUsers: 'nav.users',
  CustomersWrite: 'customers.write',
  VehiclesWrite: 'vehicles.write',
  FleetsWrite: 'fleets.write',
  ServiceCatalogWrite: 'service_catalog.write',
  OrdersWrite: 'orders.write',
  OrdersComplete: 'orders.complete',
  InventoryWrite: 'inventory.write',
  UsersAdmin: 'users.admin',
} as const;

export type FleetPermission = (typeof FleetPermission)[keyof typeof FleetPermission];
