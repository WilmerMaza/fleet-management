/**
 * Flota, asignación histórica y resumen de una flota.
 *
 * En el listado, `customerName` y `vehicleCount` son proyección de lectura
 * (el back los rellena) para no cargar clientes ni vehículos al pintar la
 * tabla. Relacionados: docs/api-contracts/04-fleets.md.
 */
import { Auditable, EntityStatus } from './common.model';

export type FleetListSortBy = 'name' | 'customerName' | 'vehicleCount' | 'status';

export interface Fleet extends Auditable {
  id: string;
  businessId: string;
  customerId: string;
  name: string;
  description?: string;
  status: EntityStatus;
  /** Snapshot del cliente en `GET /fleets`. Ausente en create/update. */
  customerName?: string;
  /** Conteo denormalizado en `GET /fleets`. Ausente en create/update. */
  vehicleCount?: number;
}

export interface FleetVehicle {
  id: string;
  businessId: string;
  fleetId: string;
  vehicleId: string;
  assignedAt: string;
  unassignedAt?: string | null;
}

/** Vehículo resumido en `GET .../fleets/{id}/summary`. */
export interface FleetAssignedVehicle {
  id: string;
  plate: string;
  brand: string;
  line: string;
  status: EntityStatus;
}

export interface FleetSummary {
  fleet: Fleet;
  vehicleCount: number;
  onTrack: number;
  upcoming: number;
  overdue: number;
  vehicles: FleetAssignedVehicle[];
}
