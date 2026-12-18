/**
 * Catálogo de módulos para la matriz Ver / Editar / Eliminar.
 *
 * Cada acción se traduce a uno o más `FleetPermission`. Códigos que no están
 * aquí (p. ej. `nav.plan`) se conservan al guardar para no perder claims.
 */
import { FleetPermission } from '../../../../core/permissions/permissions';

export type RoleMatrixAction = 'view' | 'edit' | 'delete';

export interface RoleModuleExtra {
  readonly code: FleetPermission;
  readonly label: string;
}

export interface RoleModuleDefinition {
  readonly id: string;
  readonly label: string;
  readonly section: string;
  readonly view: FleetPermission;
  readonly edit?: readonly FleetPermission[];
  readonly delete?: FleetPermission;
  readonly extras?: readonly RoleModuleExtra[];
  /** ADMIN no puede quitarse ver/editar (evita cerrarse la puerta). */
  readonly lockForAdmin?: boolean;
}

export const ROLE_MODULE_DEFINITIONS: readonly RoleModuleDefinition[] = [
  {
    id: 'dashboard',
    label: 'Inicio',
    section: 'General',
    view: FleetPermission.NavDashboard,
  },
  {
    id: 'customers',
    label: 'Clientes',
    section: 'Operación',
    view: FleetPermission.NavCustomers,
    edit: [FleetPermission.CustomersWrite],
    delete: FleetPermission.CustomersDelete,
  },
  {
    id: 'vehicles',
    label: 'Vehículos',
    section: 'Operación',
    view: FleetPermission.NavVehicles,
    edit: [FleetPermission.VehiclesWrite],
    delete: FleetPermission.VehiclesDelete,
  },
  {
    id: 'fleets',
    label: 'Flotas',
    section: 'Operación',
    view: FleetPermission.NavFleets,
    edit: [FleetPermission.FleetsWrite],
    delete: FleetPermission.FleetsDelete,
  },
  {
    id: 'orders',
    label: 'Órdenes',
    section: 'Operación',
    view: FleetPermission.NavOrders,
    edit: [FleetPermission.OrdersWrite],
    delete: FleetPermission.OrdersDelete,
    extras: [
      { code: FleetPermission.OrdersComplete, label: 'Completar orden' },
      { code: FleetPermission.OrdersAuthorize, label: 'Autorizar servicio' },
    ],
  },
  {
    id: 'sales',
    label: 'Ventas',
    section: 'Operación',
    view: FleetPermission.NavSales,
    edit: [FleetPermission.SalesCreate, FleetPermission.SalesDraftWrite],
    delete: FleetPermission.SalesCancel,
    extras: [
      { code: FleetPermission.SalesConfirm, label: 'Confirmar venta' },
      { code: FleetPermission.SalesPriceOverride, label: 'Sobrescribir precio' },
      { code: FleetPermission.SalesDiscount, label: 'Aplicar descuento' },
      { code: FleetPermission.SalesPayment, label: 'Registrar cobro' },
      { code: FleetPermission.SalesSensitive, label: 'Ver datos sensibles' },
    ],
  },
  {
    id: 'service-catalog',
    label: 'Servicios',
    section: 'Operación',
    view: FleetPermission.NavServiceCatalog,
    edit: [FleetPermission.ServiceCatalogWrite],
    delete: FleetPermission.ServiceCatalogDelete,
  },
  {
    id: 'inventory',
    label: 'Inventario',
    section: 'Inventario',
    view: FleetPermission.NavInventory,
    edit: [FleetPermission.InventoryWrite],
    delete: FleetPermission.InventoryDelete,
  },
  {
    id: 'maintenance',
    label: 'Mantenimiento',
    section: 'Mantenimiento',
    view: FleetPermission.NavMaintenance,
  },
  {
    id: 'users',
    label: 'Usuarios',
    section: 'Configuración',
    view: FleetPermission.NavUsers,
    edit: [FleetPermission.UsersAdmin],
    delete: FleetPermission.UsersDelete,
    lockForAdmin: true,
  },
  {
    id: 'branding',
    label: 'Marca',
    section: 'Configuración',
    view: FleetPermission.SettingsBranding,
    lockForAdmin: true,
  },
  {
    id: 'roles',
    label: 'Roles y permisos',
    section: 'Configuración',
    view: FleetPermission.NavRoles,
    edit: [FleetPermission.RolesWrite],
    delete: FleetPermission.RolesDelete,
    lockForAdmin: true,
  },
  {
    id: 'documents',
    label: 'Documentos',
    section: 'Próximamente',
    view: FleetPermission.NavDocuments,
  },
  {
    id: 'notifications',
    label: 'Notificaciones',
    section: 'Próximamente',
    view: FleetPermission.NavNotifications,
  },
  {
    id: 'reports',
    label: 'Reportes',
    section: 'Próximamente',
    view: FleetPermission.NavReports,
  },
  {
    id: 'portal-customer',
    label: 'Portal particular',
    section: 'Próximamente',
    view: FleetPermission.NavPortalCustomer,
  },
  {
    id: 'portal-fleet',
    label: 'Portal empresa',
    section: 'Próximamente',
    view: FleetPermission.NavPortalFleet,
  },
];

export const ROLE_MATRIX_CODES: ReadonlySet<string> = new Set(
  ROLE_MODULE_DEFINITIONS.flatMap((module) => [
    module.view,
    ...(module.edit ?? []),
    module.delete,
    ...(module.extras?.map((extra) => extra.code) ?? []),
  ]).filter((code): code is FleetPermission => !!code),
);
