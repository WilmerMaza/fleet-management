/**
 * Vehículo, logs de km y proyección de hoja de vida (actores desnormalizados).
 *
 * Relacionados: docs/api-contracts/03-vehicles.md, 07-audit.md.
 */
import { Auditable, EntityStatus, ListQuery } from './common.model';

/** Filtros de `GET /vehicles`. `fleetId` pagina los asignados a una flota. */
export type VehicleListQuery = ListQuery & {
  plate?: string;
  customerId?: string;
  fleetId?: string;
};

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
  /** Versión o acabado. Opcional: las reglas que la exigen no aplican si falta. */
  version?: string;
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
  /** Quién registró el km. FK `users.id`. */
  recordedBy?: string;
}

/**
 * Proyección de lectura de la hoja de vida. No sustituye `audit_logs`.
 * Los nombres son snapshots resueltos en el back a partir de `users`.
 */
export interface VehicleLifeHistoryItem {
  id: string;
  type: 'SERVICE' | 'MAINTENANCE' | 'EVIDENCE' | 'DOCUMENT' | 'ALERT' | 'MILEAGE';
  title: string;
  description?: string;
  occurredAt: string;
  /** Alta del registro origen (`service_orders.createdAt`, no el cierre). */
  registeredAt?: string;
  mileage?: number;
  relatedEntityType?: string;
  relatedEntityId?: string;
  actorUserId?: string;
  actorName?: string;
  operatorUserId?: string;
  operatorName?: string;
  technicianUserId?: string;
  technicianName?: string;
  closedByUserId?: string;
  closedByName?: string;
}

export interface VehicleLifeHistory {
  vehicle: Vehicle;
  items: VehicleLifeHistoryItem[];
}
