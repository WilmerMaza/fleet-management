/**
 * Rutas canónicas de la aplicación.
 *
 * Evita strings sueltos en menú y navegación programática.
 */
export const APP_PATHS = {
  login: 'auth/login',
  dashboard: 'app/dashboard',
  plan: 'app/plan',
  users: 'app/users',
  customers: 'app/customers',
  vehicles: 'app/vehicles',
  fleets: 'app/fleets',
  serviceCatalog: 'app/service-catalog',
  orders: 'app/orders',
  ordersNew: 'app/orders/new',
  inventory: 'app/inventory',
  maintenance: 'app/maintenance',
  notifications: 'app/notifications',
  documents: 'app/documents',
  reports: 'app/reports',
  portalCustomer: 'app/portal-customer',
  portalFleet: 'app/portal-fleet',
} as const;

export const APP_ROUTES = {
  login: `/${APP_PATHS.login}`,
  dashboard: `/${APP_PATHS.dashboard}`,
  plan: `/${APP_PATHS.plan}`,
  users: `/${APP_PATHS.users}`,
  customers: `/${APP_PATHS.customers}`,
  vehicles: `/${APP_PATHS.vehicles}`,
  fleets: `/${APP_PATHS.fleets}`,
  serviceCatalog: `/${APP_PATHS.serviceCatalog}`,
  orders: `/${APP_PATHS.orders}`,
  ordersNew: `/${APP_PATHS.ordersNew}`,
  inventory: `/${APP_PATHS.inventory}`,
  maintenance: `/${APP_PATHS.maintenance}`,
  notifications: `/${APP_PATHS.notifications}`,
  documents: `/${APP_PATHS.documents}`,
  reports: `/${APP_PATHS.reports}`,
  portalCustomer: `/${APP_PATHS.portalCustomer}`,
  portalFleet: `/${APP_PATHS.portalFleet}`,
} as const;

export function vehicleLifePath(id: string): string {
  return `/${APP_PATHS.vehicles}/${id}`;
}

export function orderDetailPath(id: string): string {
  return `/${APP_PATHS.orders}/${id}`;
}
