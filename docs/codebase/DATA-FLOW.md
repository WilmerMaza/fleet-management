# Data Flow

Flujo típico KONTI (verificado):

```text
Route (app.routes.ts)
  → loadComponent (feature page)
  → inject(REPOSITORY_TOKEN) / services de feature
  → MockRepository → MockDb
  → UI shared (table/filters/states)
```

## Rutas inventariadas (73)

- `/` · redirect→app/dashboard · guards: —
- `/portal` · — · guards: —
- `/portal` · lazy:src/app/features/portal-customer/portal-login.page.ts#PortalLoginPage · guards: portalGuestGuard
- `/portal/home` · lazy:src/app/features/portal-customer/portal-home.page.ts#PortalHomePage · guards: portalSessionGuard
- `/portal/loyalty/card` · lazy:src/app/features/portal-customer/portal-loyalty-card.page.ts#PortalLoyaltyCardPage · guards: —
- `/auth/login` · lazy:src/app/features/auth/pages/login/login.page.ts#LoginPage · guards: guestGuard
- `/auth/register` · lazy:src/app/features/auth/pages/register/register.page.ts#RegisterPage · guards: guestGuard
- `/app/onboarding/pending` · lazy:src/app/features/auth/pages/onboarding-pending/onboarding-pending.page.ts#OnboardingPendingPage · guards: authGuard
- `/auth/invitation/:token` · lazy:src/app/features/auth/pages/invitation/invitation.page.ts#InvitationPage · guards: —
- `/app` · lazy:src/app/core/layout/admin-shell.ts#AdminShell · guards: authGuard|operationalTenantGuard
- `/app` · redirect→dashboard · guards: —
- `/app/dashboard` · lazy:src/app/features/admin/dashboard/dashboard.page.ts#DashboardPage · guards: permissionGuard
- `/app/admin/businesses` · lazy:src/app/features/platform/businesses/platform-businesses.page.ts#PlatformBusinessesPage · guards: permissionGuard
- `/app/admin/businesses/new` · lazy:src/app/features/platform/businesses/platform-business-create.page.ts#PlatformBusinessCreatePage · guards: permissionGuard|unsavedChangesGuard
- `/app/admin/businesses/:id` · lazy:src/app/features/platform/businesses/platform-business-detail.page.ts#PlatformBusinessDetailPage · guards: permissionGuard
- `/app/admin/strategy` · lazy:src/app/features/platform/strategy/platform-strategy.page.ts#PlatformStrategyPage · guards: permissionGuard
- `/app/plan` · lazy:src/app/features/plan/plan.page.ts#PlanPage · guards: permissionGuard
- `/app/cuenta/perfil` · lazy:src/app/features/account/profile/profile.page.ts#AccountProfilePage · guards: authGuard
- `/app/cuenta/seguridad` · lazy:src/app/features/account/security/security.page.ts#AccountSecurityPage · guards: authGuard
- `/app/cuenta/notificaciones` · lazy:src/app/features/account/notifications/account-notifications.page.ts#AccountNotificationsPage · guards: authGuard
- `/app/users` · lazy:src/app/features/admin/users/users.page.ts#UsersPage · guards: permissionGuard
- `/app/users/new` · lazy:src/app/features/admin/users/user-form.page.ts#UserFormPage · guards: permissionGuard|unsavedChangesGuard
- `/app/users/:id` · lazy:src/app/features/admin/users/user-form.page.ts#UserFormPage · guards: permissionGuard|unsavedChangesGuard
- `/app/roles` · lazy:src/app/features/admin/roles/roles.page.ts#RolesPage · guards: permissionGuard
- `/app/settings/branding` · lazy:src/app/features/settings/branding/branding-form.page.ts#BrandingFormPage · guards: permissionGuard|unsavedChangesGuard
- `/app/roles/new` · lazy:src/app/features/admin/roles/role-form.page.ts#RoleFormPage · guards: permissionGuard|unsavedChangesGuard
- `/app/roles/:id` · lazy:src/app/features/admin/roles/role-form.page.ts#RoleFormPage · guards: permissionGuard|unsavedChangesGuard
- `/app/customers` · lazy:src/app/features/customers/customers.page.ts#CustomersPage · guards: permissionGuard|customerListContextGuard
- `/app/customers/new` · lazy:src/app/features/customers/customer-form.page.ts#CustomerFormPage · guards: permissionGuard|unsavedChangesGuard
- `/app/customers/:id` · lazy:src/app/features/customers/customer-detail.page.ts#CustomerDetailPage · guards: permissionGuard
- `/app/customers/:id/edit` · lazy:src/app/features/customers/customer-form.page.ts#CustomerFormPage · guards: permissionGuard|unsavedChangesGuard
- `/app/vehicles` · lazy:src/app/features/vehicles/vehicles.page.ts#VehiclesPage · guards: permissionGuard
- `/app/vehicles/new` · lazy:src/app/features/vehicles/vehicle-form.page.ts#VehicleFormPage · guards: permissionGuard|unsavedChangesGuard
- `/app/vehicles/:id` · lazy:src/app/features/vehicles/vehicle-life.page.ts#VehicleLifePage · guards: permissionGuard
- `/app/vehicles/:id/edit` · lazy:src/app/features/vehicles/vehicle-form.page.ts#VehicleFormPage · guards: permissionGuard|unsavedChangesGuard
- `/app/fleets` · lazy:src/app/features/fleets/fleets.page.ts#FleetsPage · guards: permissionGuard|fleetListContextGuard
- `/app/fleets/new` · lazy:src/app/features/fleets/fleet-form.page.ts#FleetFormPage · guards: permissionGuard|unsavedChangesGuard
- `/app/fleets/:id` · lazy:src/app/features/fleets/fleet-detail.page.ts#FleetDetailPage · guards: permissionGuard
- `/app/fleets/:id/edit` · lazy:src/app/features/fleets/fleet-form.page.ts#FleetFormPage · guards: permissionGuard|unsavedChangesGuard
- `/app/service-catalog` · lazy:src/app/features/service-catalog/service-catalog.page.ts#ServiceCatalogPage · guards: permissionGuard
- `/app/service-catalog/:id` · lazy:src/app/features/service-catalog/service-suggestions.page.ts#ServiceSuggestionsPage · guards: permissionGuard
- `/app/orders` · lazy:src/app/features/service-orders/orders.page.ts#OrdersPage · guards: permissionGuard|orderListContextGuard
- `/app/orders/new` · lazy:src/app/features/service-orders/order-wizard.page.ts#OrderWizardPage · guards: permissionGuard
- `/app/orders/:id` · lazy:src/app/features/service-orders/order-detail.page.ts#OrderDetailPage · guards: permissionGuard|unsavedChangesGuard
- `/app/sales` · lazy:src/app/features/sales/sales.page.ts#SalesPage · guards: permissionGuard
- `/app/sales/new` · lazy:src/app/features/sales/sale-form.page.ts#SaleFormPage · guards: permissionGuard
- `/app/sales/:id` · lazy:src/app/features/sales/sale-detail.page.ts#SaleDetailPage · guards: permissionGuard
- `/app/loyalty` · lazy:src/app/features/loyalty/loyalty-programs.page.ts#LoyaltyProgramsPage · guards: permissionGuard
- `/app/loyalty/desk` · lazy:src/app/features/loyalty/loyalty-desk.page.ts#LoyaltyDeskPage · guards: permissionGuard
- `/app/loyalty/programs/new` · lazy:src/app/features/loyalty/loyalty-program-form.page.ts#LoyaltyProgramFormPage · guards: permissionGuard|unsavedChangesGuard
- `/app/loyalty/programs/:id/edit` · — · guards: —
- `/app/loyalty/programs/:id` · lazy:src/app/features/loyalty/loyalty-program-detail.page.ts#LoyaltyProgramDetailPage · guards: permissionGuard|unsavedChangesGuard
- `/app/suppliers` · lazy:src/app/features/suppliers/suppliers.page.ts#SuppliersPage · guards: permissionGuard
- `/app/suppliers/new` · lazy:src/app/features/suppliers/supplier-form.page.ts#SupplierFormPage · guards: permissionGuard|unsavedChangesGuard
- `/app/suppliers/:id/edit` · lazy:src/app/features/suppliers/supplier-form.page.ts#SupplierFormPage · guards: permissionGuard|unsavedChangesGuard
- `/app/inventory` · lazy:src/app/features/inventory/inventory.page.ts#InventoryPage · guards: permissionGuard
- `/app/inventory/settings` · lazy:src/app/features/inventory/inventory-settings.page.ts#InventorySettingsPage · guards: permissionGuard
- `/app/inventory/settings/categories` · lazy:src/app/features/inventory/product-categories.page.ts#ProductCategoriesPage · guards: permissionGuard
- `/app/inventory/settings/brands` · lazy:src/app/features/inventory/product-brands.page.ts#ProductBrandsPage · guards: permissionGuard
- `/app/inventory/new` · lazy:src/app/features/inventory/product-form.page.ts#ProductFormPage · guards: permissionGuard|unsavedChangesGuard
- `/app/inventory/entry` · lazy:src/app/features/inventory/stock-operation.page.ts#StockOperationPage · guards: permissionGuard|unsavedChangesGuard
- `/app/inventory/exit` · lazy:src/app/features/inventory/stock-operation.page.ts#StockOperationPage · guards: permissionGuard|unsavedChangesGuard
- `/app/inventory/adjust` · lazy:src/app/features/inventory/stock-operation.page.ts#StockOperationPage · guards: permissionGuard|unsavedChangesGuard
- `/app/inventory/purchase-receipt` · lazy:src/app/features/inventory/purchase-receipt.page.ts#PurchaseReceiptPage · guards: permissionGuard|unsavedChangesGuard
- `/app/inventory/:id/edit` · lazy:src/app/features/inventory/product-form.page.ts#ProductFormPage · guards: permissionGuard|unsavedChangesGuard
- `/app/inventory/:id` · lazy:src/app/features/inventory/product-detail.page.ts#ProductDetailPage · guards: permissionGuard
- `/app/maintenance` · lazy:src/app/features/maintenance/maintenance.page.ts#MaintenancePage · guards: permissionGuard
- `/app/notifications` · — · guards: permissionGuard
- `/app/documents` · — · guards: permissionGuard
- `/app/reports` · — · guards: permissionGuard
- `/app/portal-customer` · redirect→/portal · guards: —
- `/app/portal-fleet` · — · guards: permissionGuard
- `/**` · redirect→app/dashboard · guards: —


## Inyecciones en customers (evidencia AST)

- `src/app/features/customers/guards/customer-list-context.guard.ts:23` inject(CustomerListStateService)
- `src/app/features/customers/guards/customer-list-context.guard.ts:31` inject(Router)
- `src/app/features/customers/services/customer-actions.service.ts:33` inject(FleetDialogService)
- `src/app/features/customers/services/customer-actions.service.ts:34` inject(CUSTOMER_REPOSITORY)
- `src/app/features/customers/services/customer-actions.service.ts:35` inject(AuthService)
- `src/app/features/customers/services/customer-actions.service.ts:36` inject(FleetToastService)
- `src/app/features/customers/customers.page.ts:123` inject(AuthService)
- `src/app/features/customers/customers.page.ts:124` inject(CUSTOMER_REPOSITORY)
- `src/app/features/customers/customers.page.ts:125` inject(PermissionService)
- `src/app/features/customers/customers.page.ts:126` inject(CustomerActionsService)
- `src/app/features/customers/customers.page.ts:127` inject(CustomerListStateService)
- `src/app/features/customers/customers.page.ts:128` inject(Router)
- `src/app/features/customers/customers.page.ts:129` inject(ActivatedRoute)
- `src/app/features/customers/customers.page.ts:130` inject(Injector)
- `src/app/features/customers/components/customer-form/customer-form.ts:86` inject(ElementRef)
- `src/app/features/customers/components/customer-form/customer-form.ts:87` inject(Injector)
- `src/app/features/customers/components/customer-form/customer-form.ts:104` inject(FormBuilder)
- `src/app/features/customers/customer-form.page.ts:76` inject(Router)
- `src/app/features/customers/customer-form.page.ts:77` inject(AuthService)
- `src/app/features/customers/customer-form.page.ts:78` inject(CUSTOMER_REPOSITORY)
- `src/app/features/customers/customer-form.page.ts:79` inject(CustomerActionsService)
- `src/app/features/customers/customer-form.page.ts:80` inject(FleetDialogService)
- `src/app/features/customers/customer-form.page.ts:81` inject(BreadcrumbService)
- `src/app/features/customers/customer-form.page.ts:82` inject(Title)
- `src/app/features/customers/customer-form.page.ts:83` inject(DestroyRef)
- `src/app/features/customers/customer-form.page.ts:87` inject(ActivatedRoute)
- `src/app/features/customers/customer-detail.page.ts:133` inject(ActivatedRoute)
- `src/app/features/customers/customer-detail.page.ts:134` inject(Router)
- `src/app/features/customers/customer-detail.page.ts:135` inject(AuthService)
- `src/app/features/customers/customer-detail.page.ts:136` inject(CUSTOMER_REPOSITORY)
- `src/app/features/customers/customer-detail.page.ts:137` inject(VEHICLE_REPOSITORY)
- `src/app/features/customers/customer-detail.page.ts:138` inject(PermissionService)
- `src/app/features/customers/customer-detail.page.ts:139` inject(CustomerActionsService)
- `src/app/features/customers/customer-detail.page.ts:140` inject(BreadcrumbService)
- `src/app/features/customers/customer-detail.page.ts:141` inject(Title)
- `src/app/features/customers/customer-detail.page.ts:142` inject(DestroyRef)

## HTTP / endpoints

Relaciones `consumes_endpoint` encontradas: **0**.

En este repo el acceso a datos de dominio pasa por repositorios mock; la ausencia de endpoints HTTP en features es **esperada**, no un fallo del índice.
