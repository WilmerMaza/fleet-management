/**
 * Rutas canónicas de la aplicación.
 *
 * Evita strings sueltos en menú y navegación programática.
 */
export const APP_PATHS = {
  login: 'auth/login',
  register: 'auth/register',
  onboardingPending: 'app/onboarding/pending',
  adminRegistrationRequests: 'app/admin/registration-requests',
  dashboard: 'app/dashboard',
  adminBusinesses: 'app/admin/businesses',
  adminBusinessesNew: 'app/admin/businesses/new',
  adminStrategy: 'app/admin/strategy',
  plan: 'app/plan',
  users: 'app/users',
  usersNew: 'app/users/new',
  roles: 'app/roles',
  rolesNew: 'app/roles/new',
  settingsBranding: 'app/settings/branding',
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
  suppliers: 'app/suppliers',
  suppliersNew: 'app/suppliers/new',
  loyalty: 'app/loyalty',
  loyaltyProgramsNew: 'app/loyalty/programs/new',
  loyaltyDesk: 'app/loyalty/desk',
  inventoryNew: 'app/inventory/new',
  inventoryEntry: 'app/inventory/entry',
  inventoryExit: 'app/inventory/exit',
  inventoryAdjust: 'app/inventory/adjust',
  inventoryPurchaseReceipt: 'app/inventory/purchase-receipt',
  inventorySettings: 'app/inventory/settings',
  inventoryCategories: 'app/inventory/settings/categories',
  inventoryBrands: 'app/inventory/settings/brands',
  inventoryEdit: 'app/inventory/:id/edit',
  maintenance: 'app/maintenance',
  notifications: 'app/notifications',
  accountProfile: 'app/cuenta/perfil',
  accountSecurity: 'app/cuenta/seguridad',
  accountNotifications: 'app/cuenta/notificaciones',
  documents: 'app/documents',
  reports: 'app/reports',
  portal: 'portal',
  portalHome: 'portal/home',
  portalCustomer: 'app/portal-customer',
  portalFleet: 'app/portal-fleet',
} as const;

export const APP_ROUTES = {
  login: `/${APP_PATHS.login}`,
  register: `/${APP_PATHS.register}`,
  onboardingPending: `/${APP_PATHS.onboardingPending}`,
  adminRegistrationRequests: `/${APP_PATHS.adminRegistrationRequests}`,
  dashboard: `/${APP_PATHS.dashboard}`,
  adminBusinesses: `/${APP_PATHS.adminBusinesses}`,
  adminBusinessesNew: `/${APP_PATHS.adminBusinessesNew}`,
  adminStrategy: `/${APP_PATHS.adminStrategy}`,
  plan: `/${APP_PATHS.plan}`,
  users: `/${APP_PATHS.users}`,
  usersNew: `/${APP_PATHS.usersNew}`,
  roles: `/${APP_PATHS.roles}`,
  rolesNew: `/${APP_PATHS.rolesNew}`,
  settingsBranding: `/${APP_PATHS.settingsBranding}`,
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
  suppliers: `/${APP_PATHS.suppliers}`,
  suppliersNew: `/${APP_PATHS.suppliersNew}`,
  loyalty: `/${APP_PATHS.loyalty}`,
  loyaltyProgramsNew: `/${APP_PATHS.loyaltyProgramsNew}`,
  loyaltyDesk: `/${APP_PATHS.loyaltyDesk}`,
  inventoryNew: `/${APP_PATHS.inventoryNew}`,
  inventoryEntry: `/${APP_PATHS.inventoryEntry}`,
  inventoryExit: `/${APP_PATHS.inventoryExit}`,
  inventoryAdjust: `/${APP_PATHS.inventoryAdjust}`,
  inventoryPurchaseReceipt: `/${APP_PATHS.inventoryPurchaseReceipt}`,
  inventorySettings: `/${APP_PATHS.inventorySettings}`,
  inventoryCategories: `/${APP_PATHS.inventoryCategories}`,
  inventoryBrands: `/${APP_PATHS.inventoryBrands}`,
  maintenance: `/${APP_PATHS.maintenance}`,
  notifications: `/${APP_PATHS.notifications}`,
  accountProfile: `/${APP_PATHS.accountProfile}`,
  accountSecurity: `/${APP_PATHS.accountSecurity}`,
  accountNotifications: `/${APP_PATHS.accountNotifications}`,
  documents: `/${APP_PATHS.documents}`,
  reports: `/${APP_PATHS.reports}`,
  portalCustomer: `/${APP_PATHS.portalCustomer}`,
  portalFleet: `/${APP_PATHS.portalFleet}`,
} as const;

export function adminBusinessDetailPath(id: string): string {
  return `/${APP_PATHS.adminBusinesses}/${id}`;
}

export function invitationPath(token: string): string {
  return `/auth/invitation/${encodeURIComponent(token)}`;
}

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

export function supplierEditPath(id: string): string {
  return `/${APP_PATHS.suppliers}/${id}/edit`;
}

/** Detalle del programa; `tab` abre una pestaña (`rules`, `design`…). */
export function loyaltyProgramDetailPath(id: string, tab?: string): string {
  const path = `/${APP_PATHS.loyalty}/programs/${id}`;
  return tab ? `${path}?tab=${encodeURIComponent(tab)}` : path;
}

export function productDetailPath(id: string): string {
  return `/${APP_PATHS.inventory}/${id}`;
}

export function productEditPath(id: string): string {
  return `/${APP_PATHS.inventory}/${id}/edit`;
}

/**
 * URL de entrada de stock con query opcional.
 *
 * Usar con `Router.navigateByUrl`. Para `routerLink`, pasar la ruta base
 * (`APP_ROUTES.inventoryEntry`) y `[queryParams]="{ productId }"` — un `?`
 * embebido en el string se percent-encodea y no navega (INV-L1).
 */
export function inventoryEntryPath(productId?: string): string {
  if (!productId) {
    return APP_ROUTES.inventoryEntry;
  }
  return `${APP_ROUTES.inventoryEntry}?productId=${encodeURIComponent(productId)}`;
}

/** @see inventoryEntryPath */
export function inventoryExitPath(productId?: string): string {
  if (!productId) {
    return APP_ROUTES.inventoryExit;
  }
  return `${APP_ROUTES.inventoryExit}?productId=${encodeURIComponent(productId)}`;
}

/** @see inventoryEntryPath */
export function inventoryAdjustPath(productId?: string): string {
  if (!productId) {
    return APP_ROUTES.inventoryAdjust;
  }
  return `${APP_ROUTES.inventoryAdjust}?productId=${encodeURIComponent(productId)}`;
}

/**
 * Alta de vehículo; opcionalmente precarga el cliente (`?customerId=`).
 *
 * Igual que las ops de inventario: `navigateByUrl` OK; con `routerLink` usar
 * `APP_ROUTES.vehiclesNew` + `queryParams`.
 */
export function vehicleNewPath(customerId?: string): string {
  if (!customerId) {
    return APP_ROUTES.vehiclesNew;
  }
  return `${APP_ROUTES.vehiclesNew}?customerId=${encodeURIComponent(customerId)}`;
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
