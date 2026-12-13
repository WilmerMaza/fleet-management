# Modules

Features detectadas bajo `src/app/features/` (23):

- `account` → `src/app/features/account/`
- `admin/dashboard` → `src/app/features/admin/dashboard/`
- `admin/roles` → `src/app/features/admin/roles/`
- `admin/users` → `src/app/features/admin/users/`
- `auth` → `src/app/features/auth/`
- `customers` → `src/app/features/customers/`
- `documents` → `src/app/features/documents/`
- `fleets` → `src/app/features/fleets/`
- `inventory` → `src/app/features/inventory/`
- `loyalty` → `src/app/features/loyalty/`
- `maintenance` → `src/app/features/maintenance/`
- `notifications` → `src/app/features/notifications/`
- `plan` → `src/app/features/plan/`
- `platform` → `src/app/features/platform/`
- `portal-customer` → `src/app/features/portal-customer/`
- `portal-fleet` → `src/app/features/portal-fleet/`
- `reports` → `src/app/features/reports/`
- `sales` → `src/app/features/sales/`
- `service-catalog` → `src/app/features/service-catalog/`
- `service-orders` → `src/app/features/service-orders/`
- `settings` → `src/app/features/settings/`
- `suppliers` → `src/app/features/suppliers/`
- `vehicles` → `src/app/features/vehicles/`

## Core

- Auth / sesión: `src/app/core/auth/`
- Guards: `src/app/core/guards/` (+ guards de feature en `features/*/guards/`)
- Layout: `src/app/core/layout/admin-shell.*`
- Navegación: `src/app/core/navigation/`
- Permisos: `src/app/core/permissions/`

## Data-access

- Modelos: `src/app/data-access/models/`
- Repositorios abstractos: `src/app/data-access/repositories/`
- Tokens: `src/app/data-access/tokens/repositories.tokens.ts`
- Mocks: `src/app/data-access/mocks/`

## Shared UI

Catálogo en `src/app/shared/` (table, filters, page-header, skeleton, dialogs, forms, …).

## Ejemplo: clientes

Archivos (muestra):

- `design-system/screens/customers/audit-crud/01-listado-1440.png` (asset)
- `design-system/screens/customers/audit-crud/02-alta-modal-1440.png` (asset)
- `design-system/screens/customers/audit-crud/03-descartar-cambios-1440.png` (asset)
- `design-system/screens/customers/audit-crud/04-consulta-persona-1440.png` (asset)
- `design-system/screens/customers/audit-crud/05-consulta-empresa-390.png` (asset)
- `design-system/screens/customers/audit-crud/06-consulta-no-encontrado-1440.png` (asset)
- `design-system/screens/customers/audit-crud/07-consulta-nombre-largo-860.png` (asset)
- `design-system/screens/customers/audit-crud/08-listado-1440.png` (asset)
- `design-system/screens/customers/audit-crud/09-busqueda-razon-social-1440.png` (asset)
- `design-system/screens/customers/audit-crud/10-alta-1440.png` (asset)
- `design-system/screens/customers/audit-crud/11-inactivar-confirm-1440.png` (asset)
- `design-system/screens/customers/audit-crud/12-detalle-persona-1440.png` (asset)
- `design-system/screens/customers/audit-crud/13-no-encontrado-1440.png` (asset)
- `design-system/screens/customers/audit-crud/14-descartar-cambios-1440.png` (asset)
- `design-system/screens/customers/audit-crud/15-detalle-empresa-390.png` (asset)
- `design-system/screens/customers/audit-crud/16-listado-390.png` (asset)
- `design-system/screens/customers/CUSTOMERS_CRUD_AUDIT.md` (markdown)
- `design-system/screens/customers/CUSTOMERS_SPEC.md` (markdown)
- `docs/api-contracts/02-customers.md` (markdown)
- `docs/api-contracts/13-portal-customer.md` (markdown)
- `docs/audits/customer-portal/evidence/desktop-documentos-1440.png` (asset)
- `docs/audits/customer-portal/evidence/desktop-kilometraje-1440.png` (asset)
- `docs/audits/customer-portal/evidence/desktop-mantenimientos-1440.png` (asset)
- `docs/audits/customer-portal/evidence/desktop-resumen-1440.png` (asset)
- `docs/audits/customer-portal/evidence/desktop-servicio-detalle-1440.png` (asset)
- `docs/audits/customer-portal/evidence/mobile-resumen-390.png` (asset)
- `docs/audits/customer-portal/VEHICLE_LIFE_AUDIT.md` (markdown)
- `docs/audits/customer-portal/VEHICLE_LIFE_IMPLEMENTATION.md` (markdown)
- `src/app/data-access/http/customer-http.repository.ts` (repository)
- `src/app/data-access/models/customer.model.ts` (model)
- `src/app/data-access/repositories/customer.repository.ts` (repository)
- `src/app/features/customers/components/customer-form/customer-form.html` (template)
- `src/app/features/customers/components/customer-form/customer-form.scss` (style)
- `src/app/features/customers/components/customer-form/customer-form.spec.ts` (unit-test)
- `src/app/features/customers/components/customer-form/customer-form.ts` (typescript)
- `src/app/features/customers/components/customer-load-error/customer-load-error.ts` (typescript)
- `src/app/features/customers/constants/customer-form.constants.ts` (constants)
- `src/app/features/customers/constants/customers-list.constants.ts` (constants)
- `src/app/features/customers/customer-detail.page.html` (template)
- `src/app/features/customers/customer-detail.page.scss` (style)

Rutas relacionadas:

- `/app/customers` lazy=true → src/app/features/customers/customers.page.ts guards=[permissionGuard, customerListContextGuard]
- `/app/customers/new` lazy=true → src/app/features/customers/customer-form.page.ts guards=[permissionGuard, unsavedChangesGuard]
- `/app/customers/:id` lazy=true → src/app/features/customers/customer-detail.page.ts guards=[permissionGuard]
- `/app/customers/:id/edit` lazy=true → src/app/features/customers/customer-form.page.ts guards=[permissionGuard, unsavedChangesGuard]
- `/app/portal-customer` lazy=false → /portal guards=[]
