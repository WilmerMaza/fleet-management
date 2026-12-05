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
  NavSuppliers: 'nav.suppliers',
  NavMaintenance: 'nav.maintenance',
  NavNotifications: 'nav.notifications',
  NavDocuments: 'nav.documents',
  NavReports: 'nav.reports',
  NavPortalCustomer: 'nav.portal_customer',
  NavPortalFleet: 'nav.portal_fleet',
  NavUsers: 'nav.users',
  NavRoles: 'nav.roles',
  CustomersWrite: 'customers.write',
  CustomersDelete: 'customers.delete',
  VehiclesWrite: 'vehicles.write',
  VehiclesDelete: 'vehicles.delete',
  FleetsWrite: 'fleets.write',
  FleetsDelete: 'fleets.delete',
  ServiceCatalogWrite: 'service_catalog.write',
  ServiceCatalogDelete: 'service_catalog.delete',
  OrdersWrite: 'orders.write',
  OrdersDelete: 'orders.delete',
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
  /** Ajustes de existencias (conteo físico). */
  InventoryAdjust: 'inventory.adjust',
  InventoryDelete: 'inventory.delete',
  SuppliersWrite: 'suppliers.write',
  SuppliersDelete: 'suppliers.delete',
  InventoryCategoriesRead: 'inventory.categories.read',
  InventoryCategoriesWrite: 'inventory.categories.write',
  InventoryBrandsRead: 'inventory.brands.read',
  InventoryBrandsWrite: 'inventory.brands.write',
  UsersAdmin: 'users.admin',
  UsersDelete: 'users.delete',
  RolesWrite: 'roles.write',
  RolesDelete: 'roles.delete',
  /** Consola plataforma (SUPER_ADMIN). */
  NavPlatformBusinesses: 'nav.platform.businesses',
  PlatformBusinessesRead: 'platform.businesses.read',
  PlatformBusinessesWrite: 'platform.businesses.write',
  NavPlatformStrategy: 'nav.platform.strategy',
  PlatformStrategyRead: 'platform.strategy.read',
} as const;

export type FleetPermission = (typeof FleetPermission)[keyof typeof FleetPermission];
