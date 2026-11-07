import { InjectionToken } from '@angular/core';
import { AuthRepository } from '../repositories/auth.repository';
import { RoleRepository } from '../repositories/role.repository';
import { CustomerRepository } from '../repositories/customer.repository';
import { VehicleRepository } from '../repositories/vehicle.repository';
import { FleetRepository } from '../repositories/fleet.repository';
import { ServiceCatalogRepository } from '../repositories/service-catalog.repository';
import { ServiceOrderRepository } from '../repositories/service-order.repository';
import { InventoryRepository } from '../repositories/inventory.repository';
import { AttachmentRepository } from '../repositories/attachment.repository';
import { MaintenanceRepository } from '../repositories/maintenance.repository';
import { ServiceSuggestionRepository } from '../repositories/service-suggestion.repository';
import { SaleRepository } from '../repositories/sale.repository';

export const AUTH_REPOSITORY = new InjectionToken<AuthRepository>('AUTH_REPOSITORY');
export const ROLE_REPOSITORY = new InjectionToken<RoleRepository>('ROLE_REPOSITORY');
export const CUSTOMER_REPOSITORY = new InjectionToken<CustomerRepository>('CUSTOMER_REPOSITORY');
export const VEHICLE_REPOSITORY = new InjectionToken<VehicleRepository>('VEHICLE_REPOSITORY');
export const FLEET_REPOSITORY = new InjectionToken<FleetRepository>('FLEET_REPOSITORY');
export const SERVICE_CATALOG_REPOSITORY = new InjectionToken<ServiceCatalogRepository>(
  'SERVICE_CATALOG_REPOSITORY',
);
export const SERVICE_ORDER_REPOSITORY = new InjectionToken<ServiceOrderRepository>(
  'SERVICE_ORDER_REPOSITORY',
);
export const INVENTORY_REPOSITORY = new InjectionToken<InventoryRepository>('INVENTORY_REPOSITORY');
export const ATTACHMENT_REPOSITORY = new InjectionToken<AttachmentRepository>(
  'ATTACHMENT_REPOSITORY',
);
export const MAINTENANCE_REPOSITORY = new InjectionToken<MaintenanceRepository>(
  'MAINTENANCE_REPOSITORY',
);
export const SERVICE_SUGGESTION_REPOSITORY = new InjectionToken<ServiceSuggestionRepository>(
  'SERVICE_SUGGESTION_REPOSITORY',
);
export const SALE_REPOSITORY = new InjectionToken<SaleRepository>('SALE_REPOSITORY');
