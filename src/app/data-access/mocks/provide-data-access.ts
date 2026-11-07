/**
 * Proveedores de repositorio: HTTP para auth, inventario, clientes, vehículos
 * y flotas; el resto sigue en mock hasta su API.
 */
import { Provider } from '@angular/core';
import { environment } from '../../../environments/environment';
import {
  ATTACHMENT_REPOSITORY,
  AUTH_REPOSITORY,
  ROLE_REPOSITORY,
  CUSTOMER_REPOSITORY,
  FLEET_REPOSITORY,
  INVENTORY_REPOSITORY,
  MAINTENANCE_REPOSITORY,
  SERVICE_CATALOG_REPOSITORY,
  SERVICE_SUGGESTION_REPOSITORY,
  SALE_REPOSITORY,
  SERVICE_ORDER_REPOSITORY,
  VEHICLE_REPOSITORY,
} from '../tokens/repositories.tokens';
import { AuthHttpRepository } from '../http/auth-http.repository';
import { CustomerHttpRepository } from '../http/customer-http.repository';
import { FleetHttpRepository } from '../http/fleet-http.repository';
import { InventoryHttpRepository } from '../http/inventory-http.repository';
import { VehicleHttpRepository } from '../http/vehicle-http.repository';
import { AuthMockRepository } from './auth-mock.repository';
import { RoleMockRepository } from './role-mock.repository';
import { CustomerMockRepository } from './customer-mock.repository';
import { VehicleMockRepository } from './vehicle-mock.repository';
import { FleetMockRepository } from './fleet-mock.repository';
import { ServiceCatalogMockRepository } from './service-catalog-mock.repository';
import { ServiceOrderMockRepository } from './service-order-mock.repository';
import { InventoryMockRepository } from './inventory-mock.repository';
import { AttachmentMockRepository } from './attachment-mock.repository';
import { MaintenanceMockRepository } from './maintenance-mock.repository';
import { ServiceSuggestionMockRepository } from './service-suggestion-mock.repository';
import { SaleMockRepository } from './sale-mock.repository';

export function provideDataAccess(): Provider[] {
  const http = environment.useHttpBackend;
  return [
    { provide: AUTH_REPOSITORY, useClass: http ? AuthHttpRepository : AuthMockRepository },
    { provide: ROLE_REPOSITORY, useClass: RoleMockRepository },
    {
      provide: CUSTOMER_REPOSITORY,
      useClass: http ? CustomerHttpRepository : CustomerMockRepository,
    },
    { provide: VEHICLE_REPOSITORY, useClass: http ? VehicleHttpRepository : VehicleMockRepository },
    { provide: FLEET_REPOSITORY, useClass: http ? FleetHttpRepository : FleetMockRepository },
    { provide: SERVICE_CATALOG_REPOSITORY, useClass: ServiceCatalogMockRepository },
    { provide: SERVICE_ORDER_REPOSITORY, useClass: ServiceOrderMockRepository },
    {
      provide: INVENTORY_REPOSITORY,
      useClass: http ? InventoryHttpRepository : InventoryMockRepository,
    },
    { provide: ATTACHMENT_REPOSITORY, useClass: AttachmentMockRepository },
    { provide: MAINTENANCE_REPOSITORY, useClass: MaintenanceMockRepository },
    { provide: SERVICE_SUGGESTION_REPOSITORY, useClass: ServiceSuggestionMockRepository },
    { provide: SALE_REPOSITORY, useClass: SaleMockRepository },
  ];
}
