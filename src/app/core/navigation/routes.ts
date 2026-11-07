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
  usersNew: 'app/users/new',
  roles: 'app/roles',
  rolesNew: 'app/roles/new',
  customers: 'app/customers',
  customersNew: 'app/customers/new',
  vehicles: 'app/vehicles',
  vehiclesNew: 'app/vehicles/new',
  fleets: 'app/fleets',
  fleetsNew: 'app/fleets/new',
  serviceCatalog: 'app/service-catalog',
  orders: 'app/orders',
  ordersNew: 'app/orders/new',
  sales: 'app/sales',
  salesNew: 'app/sales/new',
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
  usersNew: `/${APP_PATHS.usersNew}`,
  roles: `/${APP_PATHS.roles}`,
  rolesNew: `/${APP_PATHS.rolesNew}`,
  customers: `/${APP_PATHS.customers}`,
  customersNew: `/${APP_PATHS.customersNew}`,
  vehicles: `/${APP_PATHS.vehicles}`,
  vehiclesNew: `/${APP_PATHS.vehiclesNew}`,
  fleets: `/${APP_PATHS.fleets}`,
  fleetsNew: `/${APP_PATHS.fleetsNew}`,
  serviceCatalog: `/${APP_PATHS.serviceCatalog}`,
  orders: `/${APP_PATHS.orders}`,
  ordersNew: `/${APP_PATHS.ordersNew}`,
  sales: `/${APP_PATHS.sales}`,
  salesNew: `/${APP_PATHS.salesNew}`,
  inventory: `/${APP_PATHS.inventory}`,
  maintenance: `/${APP_PATHS.maintenance}`,
  notifications: `/${APP_PATHS.notifications}`,
  documents: `/${APP_PATHS.documents}`,
  reports: `/${APP_PATHS.reports}`,
  portalCustomer: `/${APP_PATHS.portalCustomer}`,
  portalFleet: `/${APP_PATHS.portalFleet}`,
} as const;

export function userEditPath(id: string): string {
  return `/${APP_PATHS.users}/${id}`;
}

export function roleEditPath(id: string): string {
  return `/${APP_PATHS.roles}/${id}`;
}

export function customerDetailPath(id: string): string {
  return `/${APP_PATHS.customers}/${id}`;
}

export function customerEditPath(id: string): string {
  return `/${APP_PATHS.customers}/${id}/edit`;
}

export function vehicleLifePath(id: string): string {
  return `/${APP_PATHS.vehicles}/${id}`;
}

export function vehicleEditPath(id: string): string {
  return `/${APP_PATHS.vehicles}/${id}/edit`;
}

export function orderDetailPath(id: string): string {
  return `/${APP_PATHS.orders}/${id}`;
}

export function saleDetailPath(id: string): string {
  return `/${APP_PATHS.sales}/${id}`;
}

export function fleetDetailPath(id: string): string {
  return `/${APP_PATHS.fleets}/${id}`;
}

export function fleetEditPath(id: string): string {
  return `/${APP_PATHS.fleets}/${id}/edit`;
}
