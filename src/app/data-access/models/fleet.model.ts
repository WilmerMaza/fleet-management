import { Auditable, EntityStatus } from './common.model';

export interface Fleet extends Auditable {
  id: string;
  businessId: string;
  customerId: string;
  name: string;
  description?: string;
  status: EntityStatus;
}

export interface FleetVehicle {
  id: string;
  businessId: string;
  fleetId: string;
  vehicleId: string;
  assignedAt: string;
  unassignedAt?: string | null;
}

export interface FleetSummary {
  fleet: Fleet;
  vehicleCount: number;
  onTrack: number;
  upcoming: number;
  overdue: number;
}
