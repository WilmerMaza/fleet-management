import { Auditable, EntityStatus } from './common.model';

export interface Vehicle extends Auditable {
  id: string;
  businessId: string;
  customerId: string;
  fleetId?: string | null;
  plate: string;
  vin?: string;
  brand: string;
  line: string;
  model?: string;
  year?: number;
  vehicleType?: string;
  color?: string;
  fuelType?: string;
  engineCapacity?: string;
  currentMileage: number;
  status: EntityStatus;
}

export interface VehicleMileageLog {
  id: string;
  businessId: string;
  vehicleId: string;
  mileage: number;
  recordedAt: string;
  source: 'SERVICE_ORDER' | 'MANUAL' | 'IMPORT';
  sourceId?: string;
  recordedBy?: string;
}

export interface VehicleLifeHistoryItem {
  id: string;
  type: 'SERVICE' | 'MAINTENANCE' | 'EVIDENCE' | 'DOCUMENT' | 'ALERT' | 'MILEAGE';
  title: string;
  description?: string;
  occurredAt: string;
  mileage?: number;
  relatedEntityType?: string;
  relatedEntityId?: string;
}

export interface VehicleLifeHistory {
  vehicle: Vehicle;
  items: VehicleLifeHistoryItem[];
}
