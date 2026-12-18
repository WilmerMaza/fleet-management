/**
 * Proveedores de repositorio: solo HTTP / API Nest (PostgreSQL vía backend).
 *
 * Dominios sin endpoint aún usan repositorios “unavailable” (sin datos demo).
 * Mantenimiento: HTTP real (list/evaluate; upsert vía complete de órdenes).
 */
import { Provider } from '@angular/core';
import {
  ATTACHMENT_REPOSITORY,
  AUTH_REPOSITORY,
  BRANDING_REPOSITORY,
  CUSTOMER_REPOSITORY,
  FLEET_REPOSITORY,
  INVENTORY_REPOSITORY,
  MAINTENANCE_REPOSITORY,
  PLATFORM_BUSINESS_REPOSITORY,
  PORTAL_REPOSITORY,
  PRODUCT_CATALOG_REPOSITORY,
  SUPPLIER_REPOSITORY,
  LOYALTY_REPOSITORY,
  ROLE_REPOSITORY,
  SALE_REPOSITORY,
  SERVICE_CATALOG_REPOSITORY,
  SERVICE_ORDER_REPOSITORY,
  SERVICE_SUGGESTION_REPOSITORY,
  VEHICLE_REPOSITORY,
} from './tokens/repositories.tokens';
import { AuthHttpRepository } from './http/auth-http.repository';
import { BrandingHttpRepository } from './http/branding-http.repository';
import { CustomerHttpRepository } from './http/customer-http.repository';
import { FleetHttpRepository } from './http/fleet-http.repository';
import { InventoryHttpRepository } from './http/inventory-http.repository';
import { PlatformBusinessHttpRepository } from './http/platform-business-http.repository';
import { ProductCatalogHttpRepository } from './http/product-catalog-http.repository';
import { SupplierHttpRepository } from './http/supplier-http.repository';
import { LoyaltyHttpRepository } from './http/loyalty-http.repository';
import { RoleHttpRepository } from './http/role-http.repository';
import { ServiceCatalogHttpRepository } from './http/service-catalog-http.repository';
import { ServiceOrderHttpRepository } from './http/service-order-http.repository';
import { MaintenanceHttpRepository } from './http/maintenance-http.repository';
import { PortalHttpRepository } from './http/portal-http.repository';
import { PortalMockRepository } from './mocks/portal-mock.repository';
import {
  AttachmentUnavailableRepository,
  SaleUnavailableRepository,
  ServiceSuggestionUnavailableRepository,
} from './http/unavailable-repositories';
import { VehicleHttpRepository } from './http/vehicle-http.repository';
import { environment } from '../../environments/environment';

export function provideDataAccess(): Provider[] {
  return [
    { provide: AUTH_REPOSITORY, useClass: AuthHttpRepository },
    { provide: PLATFORM_BUSINESS_REPOSITORY, useClass: PlatformBusinessHttpRepository },
    { provide: ROLE_REPOSITORY, useClass: RoleHttpRepository },
    { provide: BRANDING_REPOSITORY, useClass: BrandingHttpRepository },
    { provide: CUSTOMER_REPOSITORY, useClass: CustomerHttpRepository },
    { provide: VEHICLE_REPOSITORY, useClass: VehicleHttpRepository },
    { provide: FLEET_REPOSITORY, useClass: FleetHttpRepository },
    { provide: SERVICE_CATALOG_REPOSITORY, useClass: ServiceCatalogHttpRepository },
    { provide: SERVICE_ORDER_REPOSITORY, useClass: ServiceOrderHttpRepository },
    { provide: INVENTORY_REPOSITORY, useClass: InventoryHttpRepository },
    { provide: PRODUCT_CATALOG_REPOSITORY, useClass: ProductCatalogHttpRepository },
    { provide: SUPPLIER_REPOSITORY, useClass: SupplierHttpRepository },
    { provide: LOYALTY_REPOSITORY, useClass: LoyaltyHttpRepository },
    { provide: ATTACHMENT_REPOSITORY, useClass: AttachmentUnavailableRepository },
    { provide: MAINTENANCE_REPOSITORY, useClass: MaintenanceHttpRepository },
    // Capturas locales: si useMocks, portal mock. Runtime normal = HTTP.
    {
      provide: PORTAL_REPOSITORY,
      useClass: environment.useMocks ? PortalMockRepository : PortalHttpRepository,
    },
    { provide: SERVICE_SUGGESTION_REPOSITORY, useClass: ServiceSuggestionUnavailableRepository },
    { provide: SALE_REPOSITORY, useClass: SaleUnavailableRepository },
  ];
}
