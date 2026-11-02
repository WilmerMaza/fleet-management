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
  /** Registrar la decisión del cliente sobre un servicio agregado en ejecución. */
  OrdersAuthorize: 'orders.authorize',
  NavSales: 'nav.sales',
  SalesCreate: 'sales.create',
  SalesDraftWrite: 'sales.draft.write',
  SalesConfirm: 'sales.confirm',
  SalesPriceOverride: 'sales.price.override',
  SalesDiscount: 'sales.discount',
  SalesPayment: 'sales.payment.write',
  SalesCancel: 'sales.cancel',
  SalesSensitive: 'sales.sensitive.read',
  InventoryWrite: 'inventory.write',
  UsersAdmin: 'users.admin',
} as const;

export type FleetPermission = (typeof FleetPermission)[keyof typeof FleetPermission];
