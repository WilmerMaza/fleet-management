/**
 * Rutas de la aplicación.
 *
 * data.permissions alimenta permissionGuard; URLs existentes se conservan.
 */
import { Routes } from '@angular/router';
import { authGuard, guestGuard } from './core/guards/auth.guard';
import { AdminShell } from './core/layout/admin-shell';
import { loadModulePlaceholder } from './core/navigation/placeholder-loader';
import { permissionGuard } from './core/permissions/permission.guard';
import { FleetPermission } from './core/permissions/permissions';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'app/dashboard' },
  {
    path: 'auth/login',
    canActivate: [guestGuard],
    loadComponent: () =>
      import('./features/auth/login.page').then((m) => m.LoginPage),
  },
  {
    path: 'app',
    canActivate: [authGuard],
    component: AdminShell,
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
      {
        path: 'dashboard',
        canActivate: [permissionGuard],
        data: { permissions: [FleetPermission.NavDashboard] },
        loadComponent: () =>
          import('./features/admin/dashboard/dashboard.page').then((m) => m.DashboardPage),
      },
      {
        path: 'plan',
        canActivate: [permissionGuard],
        data: { permissions: [FleetPermission.NavPlan] },
        loadComponent: () => import('./features/plan/plan.page').then((m) => m.PlanPage),
      },
      {
        path: 'users',
        canActivate: [permissionGuard],
        data: { permissions: [FleetPermission.NavUsers] },
        loadComponent: () =>
          import('./features/admin/users/users.page').then((m) => m.UsersPage),
      },
      {
        path: 'customers',
        canActivate: [permissionGuard],
        data: { permissions: [FleetPermission.NavCustomers] },
        loadComponent: () =>
          import('./features/customers/customers.page').then((m) => m.CustomersPage),
      },
      {
        path: 'vehicles',
        canActivate: [permissionGuard],
        data: { permissions: [FleetPermission.NavVehicles] },
        loadComponent: () =>
          import('./features/vehicles/vehicles.page').then((m) => m.VehiclesPage),
      },
      {
        path: 'vehicles/:id',
        canActivate: [permissionGuard],
        data: { permissions: [FleetPermission.NavVehicles] },
        loadComponent: () =>
          import('./features/vehicles/vehicle-life.page').then((m) => m.VehicleLifePage),
      },
      {
        path: 'fleets',
        canActivate: [permissionGuard],
        data: { permissions: [FleetPermission.NavFleets] },
        loadComponent: () => import('./features/fleets/fleets.page').then((m) => m.FleetsPage),
      },
      {
        path: 'service-catalog',
        canActivate: [permissionGuard],
        data: { permissions: [FleetPermission.NavServiceCatalog] },
        loadComponent: () =>
          import('./features/service-catalog/service-catalog.page').then(
            (m) => m.ServiceCatalogPage,
          ),
      },
      {
        path: 'orders',
        canActivate: [permissionGuard],
        data: { permissions: [FleetPermission.NavOrders] },
        loadComponent: () =>
          import('./features/service-orders/orders.page').then((m) => m.OrdersPage),
      },
      {
        path: 'orders/new',
        canActivate: [permissionGuard],
        data: { permissions: [FleetPermission.OrdersWrite] },
        loadComponent: () =>
          import('./features/service-orders/order-wizard.page').then((m) => m.OrderWizardPage),
      },
      {
        path: 'orders/:id',
        canActivate: [permissionGuard],
        data: { permissions: [FleetPermission.NavOrders] },
        loadComponent: () =>
          import('./features/service-orders/order-detail.page').then((m) => m.OrderDetailPage),
      },
      {
        path: 'inventory',
        canActivate: [permissionGuard],
        data: { permissions: [FleetPermission.NavInventory] },
        loadComponent: () =>
          import('./features/inventory/inventory.page').then((m) => m.InventoryPage),
      },
      {
        path: 'maintenance',
        canActivate: [permissionGuard],
        data: { permissions: [FleetPermission.NavMaintenance] },
        loadComponent: () =>
          import('./features/maintenance/maintenance.page').then((m) => m.MaintenancePage),
      },
      {
        path: 'notifications',
        canActivate: [permissionGuard],
        data: {
          permissions: [FleetPermission.NavNotifications],
          title: 'Notificaciones',
          description: 'Alertas de mantenimiento, documentos y órdenes.',
          status: 'MVP2 — placeholder de arquitectura',
          contractDoc: 'docs/api-contracts/12-notifications.md',
        },
        loadComponent: loadModulePlaceholder,
      },
      {
        path: 'documents',
        canActivate: [permissionGuard],
        data: {
          permissions: [FleetPermission.NavDocuments],
          title: 'Documentos vehiculares',
          description: 'SOAT, RTM, seguros e impuestos con vencimientos y alertas.',
          status: 'MVP2 — placeholder (SOAT/RTM como documentos, no columnas en vehicles)',
          contractDoc: 'docs/api-contracts/15-documents.md',
        },
        loadComponent: loadModulePlaceholder,
      },
      {
        path: 'reports',
        canActivate: [permissionGuard],
        data: {
          permissions: [FleetPermission.NavReports],
          title: 'Reportes',
          description: 'Indicadores operativos de flota, órdenes e inventario.',
          status: 'MVP3 — placeholder de arquitectura',
          contractDoc: 'docs/api-contracts/22-reports.md',
        },
        loadComponent: loadModulePlaceholder,
      },
      {
        path: 'portal-customer',
        canActivate: [permissionGuard],
        data: {
          permissions: [FleetPermission.NavPortalCustomer],
          title: 'Portal particular',
          description: 'Vista del cliente sobre sus vehículos e historial.',
          status: 'MVP2/3 — placeholder de arquitectura',
          contractDoc: 'docs/api-contracts/13-portal-customer.md',
        },
        loadComponent: loadModulePlaceholder,
      },
      {
        path: 'portal-fleet',
        canActivate: [permissionGuard],
        data: {
          permissions: [FleetPermission.NavPortalFleet],
          title: 'Portal empresa',
          description: 'Gestión de flota para el cliente empresa.',
          status: 'MVP2/3 — placeholder de arquitectura',
          contractDoc: 'docs/api-contracts/14-portal-fleet.md',
        },
        loadComponent: loadModulePlaceholder,
      },
    ],
  },
  { path: '**', redirectTo: 'app/dashboard' },
];
