import { Auditable, EntityStatus } from './common.model';

export interface ServiceType extends Auditable {
  id: string;
  businessId: string;
  code: string;
  name: string;
  category?: string;
  description?: string;
  status: EntityStatus;
  parameters?: Record<string, unknown>;
}

export type ServiceOrderStatus =
  | 'DRAFT'
  | 'OPEN'
  | 'IN_PROGRESS'
  | 'COMPLETED'
  | 'CANCELLED';

export interface ServiceOrderItem {
  id: string;
  serviceTypeId: string;
  serviceTypeCode: string;
  serviceTypeName: string;
  notes?: string;
  productUsages: ServiceOrderProductUsage[];
}

export interface ServiceOrderProductUsage {
  productId: string;
  productName: string;
  sku?: string;
  quantity: number;
  unit: string;
}

export interface ServiceOrder extends Auditable {
  id: string;
  businessId: string;
  orderNumber: string;
  customerId: string;
  vehicleId: string;
  status: ServiceOrderStatus;
  openedAt: string;
  closedAt?: string | null;
  mileage: number;
  technicianUserId?: string;
  operatorUserId?: string;
  observations?: string;
  items: ServiceOrderItem[];
  nextMaintenanceMileage?: number | null;
  nextMaintenanceDate?: string | null;
  maintenanceRule?: 'MILEAGE' | 'TIME' | 'WHICHEVER_FIRST' | null;
}
