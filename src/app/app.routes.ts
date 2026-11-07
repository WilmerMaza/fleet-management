/**
 * Rutas de la aplicación.
 *
 * `data.permissions` alimenta `permissionGuard`; `data.breadcrumbs` declara el
 * rastro de cada pantalla por debajo de "Inicio" (`breadcrumbData`). Las URLs
 * existentes se conservan.
 *
 * Clientes, vehículos y flotas: alta (`…/new`) y edición (`…/:id/edit`) son
 * páginas con permiso de escritura y `unsavedChangesGuard`; `…/new` va antes
 * de `…/:id` para que "new" no se lea como id. Los listados de clientes y
 * flotas restauran su último contexto con el guard de lista cuando faltan
 * query params. `title` fija el documento (AU-N3); el detalle lo sustituye
 * por el nombre.
 *
 * Relacionados: core/navigation/breadcrumbs.ts, core/navigation/navigation.config.ts.
 */
import { Routes } from '@angular/router';
import { authGuard, guestGuard } from './core/guards/auth.guard';
import { unsavedChangesGuard } from './core/guards/unsaved-changes.guard';
import { breadcrumbData, navCrumb } from './core/navigation/breadcrumbs';
import { loadModulePlaceholder } from './core/navigation/placeholder-loader';
import { permissionGuard } from './core/permissions/permission.guard';
import { FleetPermission } from './core/permissions/permissions';
import { customerListContextGuard } from './features/customers/guards/customer-list-context.guard';
import { fleetListContextGuard } from './features/fleets/guards/fleet-list-context.guard';
import { orderListContextGuard } from './features/service-orders/guards/order-list-context.guard';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'app/dashboard' },
  {
    path: 'auth/login',
    canActivate: [guestGuard],
    loadComponent: () => import('./features/auth/pages/login/login.page').then((m) => m.LoginPage),
  },
  {
    path: 'app',
    canActivate: [authGuard],
    // Lazy: el shell (sidenav, menú de usuario, tooltips) no viaja en el bundle de Login.
    loadComponent: () => import('./core/layout/admin-shell').then((m) => m.AdminShell),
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
        data: {
          permissions: [FleetPermission.NavPlan],
          ...breadcrumbData({ label: 'Plan del producto' }),
        },
        loadComponent: () => import('./features/plan/plan.page').then((m) => m.PlanPage),
      },
      {
        path: 'users',
        title: 'Usuarios · KONTI',
        canActivate: [permissionGuard],
        data: { permissions: [FleetPermission.NavUsers], ...breadcrumbData(navCrumb('users')) },
        loadComponent: () => import('./features/admin/users/users.page').then((m) => m.UsersPage),
      },
      {
        path: 'users/new',
        title: 'Nuevo usuario · KONTI',
        // Formulario de alta.
        canActivate: [permissionGuard],
        canDeactivate: [unsavedChangesGuard],
        data: {
          permissions: [FleetPermission.UsersAdmin],
          ...breadcrumbData(navCrumb('users'), { label: 'Nuevo usuario' }),
        },
        loadComponent: () =>
          import('./features/admin/users/user-form.page').then((m) => m.UserFormPage),
      },
      {
        path: 'users/:id',
        title: 'Editar usuario · KONTI',
        canActivate: [permissionGuard],
        canDeactivate: [unsavedChangesGuard],
        data: {
          permissions: [FleetPermission.UsersAdmin],
          ...breadcrumbData(navCrumb('users'), { label: 'Editar usuario' }),
        },
        loadComponent: () =>
          import('./features/admin/users/user-form.page').then((m) => m.UserFormPage),
      },
      {
        path: 'roles',
        title: 'Roles y permisos · KONTI',
        canActivate: [permissionGuard],
        data: { permissions: [FleetPermission.NavRoles], ...breadcrumbData(navCrumb('roles')) },
        loadComponent: () => import('./features/admin/roles/roles.page').then((m) => m.RolesPage),
      },
      {
        path: 'roles/new',
        title: 'Nuevo rol · KONTI',
        canActivate: [permissionGuard],
        canDeactivate: [unsavedChangesGuard],
        data: {
          permissions: [FleetPermission.RolesWrite],
          ...breadcrumbData(navCrumb('roles'), { label: 'Nuevo rol' }),
        },
        loadComponent: () =>
          import('./features/admin/roles/role-form.page').then((m) => m.RoleFormPage),
      },
      {
        path: 'roles/:id',
        title: 'Editar rol · KONTI',
        canActivate: [permissionGuard],
        canDeactivate: [unsavedChangesGuard],
        data: {
          permissions: [FleetPermission.RolesWrite],
          ...breadcrumbData(navCrumb('roles'), { label: 'Editar rol' }),
        },
        loadComponent: () =>
          import('./features/admin/roles/role-form.page').then((m) => m.RoleFormPage),
      },
      {
        path: 'customers',
        title: 'Clientes · KONTI',
        canActivate: [permissionGuard, customerListContextGuard],
        // El menú navega al mismo path sin query: hay que reejecutar el guard
        // para restaurar `?q=` (AU-N2b), no duplicar esa lógica en la página.
        runGuardsAndResolvers: 'paramsOrQueryParamsChange',
        data: {
          permissions: [FleetPermission.NavCustomers],
          ...breadcrumbData(navCrumb('customers')),
        },
        loadComponent: () =>
          import('./features/customers/customers.page').then((m) => m.CustomersPage),
      },
      {
        path: 'customers/new',
        title: 'Nuevo cliente · KONTI',
        canActivate: [permissionGuard],
        canDeactivate: [unsavedChangesGuard],
        data: {
          permissions: [FleetPermission.CustomersWrite],
          ...breadcrumbData(navCrumb('customers'), { label: 'Nuevo cliente' }),
        },
        loadComponent: () =>
          import('./features/customers/customer-form.page').then((m) => m.CustomerFormPage),
      },
      {
        path: 'customers/:id',
        title: 'Cliente · KONTI',
        canActivate: [permissionGuard],
        data: {
          permissions: [FleetPermission.NavCustomers],
          ...breadcrumbData(navCrumb('customers'), { label: 'Cliente' }),
        },
        loadComponent: () =>
          import('./features/customers/customer-detail.page').then((m) => m.CustomerDetailPage),
      },
      {
        path: 'customers/:id/edit',
        title: 'Editar cliente · KONTI',
        canActivate: [permissionGuard],
        canDeactivate: [unsavedChangesGuard],
        data: {
          permissions: [FleetPermission.CustomersWrite],
          ...breadcrumbData(navCrumb('customers'), { label: 'Editar cliente' }),
        },
        loadComponent: () =>
          import('./features/customers/customer-form.page').then((m) => m.CustomerFormPage),
      },
      {
        path: 'vehicles',
        title: 'Vehículos · KONTI',
        canActivate: [permissionGuard],
        data: {
          permissions: [FleetPermission.NavVehicles],
          ...breadcrumbData(navCrumb('vehicles')),
        },
        loadComponent: () =>
          import('./features/vehicles/vehicles.page').then((m) => m.VehiclesPage),
      },
      {
        path: 'vehicles/new',
        title: 'Nuevo vehículo · KONTI',
        canActivate: [permissionGuard],
        canDeactivate: [unsavedChangesGuard],
        data: {
          permissions: [FleetPermission.VehiclesWrite],
          ...breadcrumbData(navCrumb('vehicles'), { label: 'Nuevo vehículo' }),
        },
        loadComponent: () =>
          import('./features/vehicles/vehicle-form.page').then((m) => m.VehicleFormPage),
      },
      {
        path: 'vehicles/:id',
        title: 'Hoja de vida · KONTI',
        canActivate: [permissionGuard],
        data: {
          permissions: [FleetPermission.NavVehicles],
          ...breadcrumbData(navCrumb('vehicles'), { label: 'Hoja de vida' }),
        },
        loadComponent: () =>
          import('./features/vehicles/vehicle-life.page').then((m) => m.VehicleLifePage),
      },
      {
        path: 'vehicles/:id/edit',
        title: 'Editar vehículo · KONTI',
        canActivate: [permissionGuard],
        canDeactivate: [unsavedChangesGuard],
        data: {
          permissions: [FleetPermission.VehiclesWrite],
          ...breadcrumbData(navCrumb('vehicles'), { label: 'Editar vehículo' }),
        },
        loadComponent: () =>
          import('./features/vehicles/vehicle-form.page').then((m) => m.VehicleFormPage),
      },
      {
        path: 'fleets',
        title: 'Flotas · KONTI',
        canActivate: [permissionGuard, fleetListContextGuard],
        runGuardsAndResolvers: 'paramsOrQueryParamsChange',
        data: { permissions: [FleetPermission.NavFleets], ...breadcrumbData(navCrumb('fleets')) },
        loadComponent: () => import('./features/fleets/fleets.page').then((m) => m.FleetsPage),
      },
      {
        path: 'fleets/new',
        title: 'Nueva flota · KONTI',
        canActivate: [permissionGuard],
        canDeactivate: [unsavedChangesGuard],
        data: {
          permissions: [FleetPermission.FleetsWrite],
          ...breadcrumbData(navCrumb('fleets'), { label: 'Nueva flota' }),
        },
        loadComponent: () =>
          import('./features/fleets/fleet-form.page').then((m) => m.FleetFormPage),
      },
      {
        path: 'fleets/:id',
        title: 'Flota · KONTI',
        canActivate: [permissionGuard],
        data: {
          permissions: [FleetPermission.NavFleets],
          ...breadcrumbData(navCrumb('fleets'), { label: 'Flota' }),
        },
        loadComponent: () =>
          import('./features/fleets/fleet-detail.page').then((m) => m.FleetDetailPage),
      },
      {
        path: 'fleets/:id/edit',
        title: 'Editar flota · KONTI',
        canActivate: [permissionGuard],
        canDeactivate: [unsavedChangesGuard],
        data: {
          permissions: [FleetPermission.FleetsWrite],
          ...breadcrumbData(navCrumb('fleets'), { label: 'Editar flota' }),
        },
        loadComponent: () =>
          import('./features/fleets/fleet-form.page').then((m) => m.FleetFormPage),
      },
      {
        path: 'service-catalog',
        canActivate: [permissionGuard],
        data: {
          permissions: [FleetPermission.NavServiceCatalog],
          ...breadcrumbData(navCrumb('service-catalog')),
        },
        loadComponent: () =>
          import('./features/service-catalog/service-catalog.page').then(
            (m) => m.ServiceCatalogPage,
          ),
      },
      {
        path: 'service-catalog/:id',
        title: 'Productos sugeridos · KONTI',
        canActivate: [permissionGuard],
        data: {
          permissions: [FleetPermission.NavServiceCatalog],
          ...breadcrumbData(navCrumb('service-catalog'), { label: 'Productos sugeridos' }),
        },
        loadComponent: () =>
          import('./features/service-catalog/service-suggestions.page').then(
            (m) => m.ServiceSuggestionsPage,
          ),
      },
      {
        path: 'orders',
        title: 'Órdenes · KONTI',
        canActivate: [permissionGuard, orderListContextGuard],
        runGuardsAndResolvers: 'paramsOrQueryParamsChange',
        data: { permissions: [FleetPermission.NavOrders], ...breadcrumbData(navCrumb('orders')) },
        loadComponent: () =>
          import('./features/service-orders/orders.page').then((m) => m.OrdersPage),
      },
      {
        path: 'orders/new',
        canActivate: [permissionGuard],
        data: {
          permissions: [FleetPermission.OrdersWrite],
          ...breadcrumbData(navCrumb('orders'), { label: 'Nueva orden' }),
        },
        loadComponent: () =>
          import('./features/service-orders/order-wizard.page').then((m) => m.OrderWizardPage),
      },
      {
        path: 'orders/:id',
        canActivate: [permissionGuard],
        data: {
          permissions: [FleetPermission.NavOrders],
          ...breadcrumbData(navCrumb('orders'), { label: 'Orden' }),
        },
        loadComponent: () =>
          import('./features/service-orders/order-detail.page').then((m) => m.OrderDetailPage),
      },
      {
        path: 'sales',
        title: 'Ventas · KONTI',
        canActivate: [permissionGuard],
        data: { permissions: [FleetPermission.NavSales], ...breadcrumbData(navCrumb('sales')) },
        loadComponent: () => import('./features/sales/sales.page').then((m) => m.SalesPage),
      },
      {
        path: 'sales/new',
        title: 'Nueva venta · KONTI',
        canActivate: [permissionGuard],
        data: {
          permissions: [FleetPermission.SalesCreate],
          ...breadcrumbData(navCrumb('sales'), { label: 'Nueva venta' }),
        },
        loadComponent: () => import('./features/sales/sale-form.page').then((m) => m.SaleFormPage),
      },
      {
        path: 'sales/:id',
        title: 'Venta · KONTI',
        canActivate: [permissionGuard],
        data: {
          permissions: [FleetPermission.NavSales],
          ...breadcrumbData(navCrumb('sales'), { label: 'Venta' }),
        },
        loadComponent: () =>
          import('./features/sales/sale-detail.page').then((m) => m.SaleDetailPage),
      },
      {
        path: 'inventory',
        canActivate: [permissionGuard],
        data: {
          permissions: [FleetPermission.NavInventory],
          ...breadcrumbData(navCrumb('inventory')),
        },
        loadComponent: () =>
          import('./features/inventory/inventory.page').then((m) => m.InventoryPage),
      },
      {
        path: 'maintenance',
        canActivate: [permissionGuard],
        data: {
          permissions: [FleetPermission.NavMaintenance],
          ...breadcrumbData(navCrumb('maintenance')),
        },
        loadComponent: () =>
          import('./features/maintenance/maintenance.page').then((m) => m.MaintenancePage),
      },
      {
        path: 'notifications',
        canActivate: [permissionGuard],
        data: {
          permissions: [FleetPermission.NavNotifications],
          ...breadcrumbData(navCrumb('notifications')),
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
          ...breadcrumbData(navCrumb('documents')),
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
          ...breadcrumbData(navCrumb('reports')),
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
          ...breadcrumbData(navCrumb('portal-customer')),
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
          ...breadcrumbData(navCrumb('portal-fleet')),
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
