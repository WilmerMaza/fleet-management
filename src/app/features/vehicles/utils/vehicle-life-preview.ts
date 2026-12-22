/**
 * Vista previa de la hoja de vida que viaja en el estado de navegación.
 *
 * Especialización de `shared/motion/fleet-entity-preview.ts` para vehículos:
 * el listado ya conoce placa, marca y línea y los envía como `state` para que
 * la hoja de vida pinte su encabezado mientras carga (shared element, KMDS-006).
 *
 * Relacionados: vehicles-list.constants.ts, vehicle-life.page.ts,
 * design-system/motion/MOTION-IMPLEMENTATION.md §4.
 */
import { Vehicle } from '../../../data-access/models';
import {
  entityPreviewState,
  entityPreviewStateKey,
  FleetEntityPreview,
  readEntityPreview,
} from '../../../shared/motion/fleet-entity-preview';

export const VEHICLE_PREVIEW_STATE_KEY = entityPreviewStateKey('vehicle');

export type VehicleLifePreview = FleetEntityPreview;

type VehicleTitleSource = Pick<Vehicle, 'brand' | 'line' | 'plate'>;

/** Título del encabezado de la hoja de vida: `Marca Línea · PLACA`. */
export function vehicleLifeTitle(vehicle: VehicleTitleSource): string {
  return `${vehicle.brand} ${vehicle.line} · ${vehicle.plate}`;
}

export function vehicleLifePreviewState(
  vehicle: VehicleTitleSource & Pick<Vehicle, 'id'>,
): Record<string, unknown> {
  return entityPreviewState('vehicle', vehicle.id, vehicleLifeTitle(vehicle));
}

export function readVehicleLifePreview(
  state: unknown,
  vehicleId: string | null,
): VehicleLifePreview | null {
  return readEntityPreview(state, 'vehicle', vehicleId);
}
