/**
 * Mapa rol mock → permisos.
 *
 * Sustituible cuando el API envíe permissionCodes reales en la sesión.
 */
import { RoleCode } from '../../data-access/models';
import { FleetPermission } from './permissions';

const ALL_NAV: FleetPermission[] = [
  FleetPermission.NavDashboard,
  FleetPermission.NavPlan,
  FleetPermission.NavCustomers,
  FleetPermission.NavVehicles,
  FleetPermission.NavFleets,
  FleetPermission.NavOrders,
  FleetPermission.NavServiceCatalog,
  FleetPermission.NavInventory,
  FleetPermission.NavMaintenance,
  FleetPermission.NavNotifications,
  FleetPermission.NavDocuments,
  FleetPermission.NavReports,
  FleetPermission.NavPortalCustomer,
  FleetPermission.NavPortalFleet,
  FleetPermission.NavUsers,
];

const OPS_WRITE: FleetPermission[] = [
  FleetPermission.CustomersWrite,
  FleetPermission.VehiclesWrite,
  FleetPermission.FleetsWrite,
  FleetPermission.ServiceCatalogWrite,
  FleetPermission.OrdersWrite,
  FleetPermission.OrdersComplete,
];

export const ROLE_PERMISSIONS: Record<RoleCode, readonly FleetPermission[]> = {
  ADMIN: [
    ...ALL_NAV,
    ...OPS_WRITE,
    FleetPermission.OrdersAuthorize,
    FleetPermission.NavSales,
    FleetPermission.SalesCreate,
    FleetPermission.SalesDraftWrite,
    FleetPermission.SalesConfirm,
    FleetPermission.SalesPriceOverride,
    FleetPermission.SalesDiscount,
    FleetPermission.SalesPayment,
    FleetPermission.SalesCancel,
    FleetPermission.SalesSensitive,
    FleetPermission.InventoryWrite,
    FleetPermission.UsersAdmin,
  ],
  OPERATOR: [
    FleetPermission.NavDashboard,
    FleetPermission.NavPlan,
    FleetPermission.NavCustomers,
    FleetPermission.NavVehicles,
    FleetPermission.NavFleets,
    FleetPermission.NavOrders,
    FleetPermission.NavServiceCatalog,
    FleetPermission.NavMaintenance,
    FleetPermission.NavNotifications,
    FleetPermission.NavDocuments,
    ...OPS_WRITE,
    FleetPermission.OrdersAuthorize,
    FleetPermission.NavSales,
    FleetPermission.SalesCreate,
    FleetPermission.SalesDraftWrite,
    FleetPermission.SalesConfirm,
    FleetPermission.SalesDiscount,
    FleetPermission.SalesPayment,
    FleetPermission.SalesCancel,
  ],
  TECHNICIAN: [
    FleetPermission.NavDashboard,
    FleetPermission.NavVehicles,
    FleetPermission.NavOrders,
    FleetPermission.NavMaintenance,
    FleetPermission.NavInventory,
    FleetPermission.OrdersWrite,
    FleetPermission.OrdersComplete,
  ],
  INVENTORY: [
    FleetPermission.NavDashboard,
    FleetPermission.NavInventory,
    FleetPermission.NavOrders,
    FleetPermission.InventoryWrite,
  ],
  FLEET_MANAGER: [
    FleetPermission.NavDashboard,
    FleetPermission.NavVehicles,
    FleetPermission.NavFleets,
    FleetPermission.NavOrders,
    FleetPermission.NavMaintenance,
    FleetPermission.NavDocuments,
    FleetPermission.NavReports,
    FleetPermission.NavPortalFleet,
    FleetPermission.VehiclesWrite,
    FleetPermission.FleetsWrite,
  ],
  CUSTOMER: [FleetPermission.NavPortalCustomer, FleetPermission.NavDocuments],
};
