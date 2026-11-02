import { Provider } from '@angular/core';
import { environment } from '../../../environments/environment';
import {
  ATTACHMENT_REPOSITORY,
  AUTH_REPOSITORY,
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
import { AuthMockRepository } from './auth-mock.repository';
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
  if (!environment.useMocks) {
    // HTTP repositories will replace mocks when backend is ready.
    // Keep mocks as fallback until HTTP adapters exist.
  }

  return [
    { provide: AUTH_REPOSITORY, useClass: AuthMockRepository },
    { provide: CUSTOMER_REPOSITORY, useClass: CustomerMockRepository },
    { provide: VEHICLE_REPOSITORY, useClass: VehicleMockRepository },
    { provide: FLEET_REPOSITORY, useClass: FleetMockRepository },
    { provide: SERVICE_CATALOG_REPOSITORY, useClass: ServiceCatalogMockRepository },
    { provide: SERVICE_ORDER_REPOSITORY, useClass: ServiceOrderMockRepository },
    { provide: INVENTORY_REPOSITORY, useClass: InventoryMockRepository },
    { provide: ATTACHMENT_REPOSITORY, useClass: AttachmentMockRepository },
    { provide: MAINTENANCE_REPOSITORY, useClass: MaintenanceMockRepository },
    { provide: SERVICE_SUGGESTION_REPOSITORY, useClass: ServiceSuggestionMockRepository },
    { provide: SALE_REPOSITORY, useClass: SaleMockRepository },
  ];
}
