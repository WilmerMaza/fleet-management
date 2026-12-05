/**
 * Copys, iconos y filtros de la hoja de vida del vehículo.
 *
 * Los tipos coinciden con `VehicleLifeHistoryItem.type`. El filtro es en
 * cliente: el historial ya llega agregado por `getLifeHistory`.
 *
 * Relacionados: vehicle-life.page.ts, utils/vehicle-life.ts, VEHICLES_SPEC.md.
 */
import { VehicleLifeHistoryItem } from '../../../data-access/models';

export type VehicleLifeEventType = VehicleLifeHistoryItem['type'];

export const VEHICLE_LIFE_TYPE_LABEL: Record<VehicleLifeEventType, string> = {
  SERVICE: 'Servicio',
  MAINTENANCE: 'Mantenimiento',
  EVIDENCE: 'Evidencia',
  DOCUMENT: 'Documento',
  ALERT: 'Alerta',
  MILEAGE: 'Kilometraje',
};

export const VEHICLE_LIFE_TYPE_ICON: Record<VehicleLifeEventType, string> = {
  SERVICE: 'build',
  MAINTENANCE: 'event_repeat',
  EVIDENCE: 'attach_file',
  DOCUMENT: 'description',
  ALERT: 'warning',
  MILEAGE: 'speed',
};

export const VEHICLE_MILEAGE_SOURCE_LABEL: Record<string, string> = {
  SERVICE_ORDER: 'Orden de servicio',
  MANUAL: 'Registro manual',
  IMPORT: 'Importación',
};

export const VEHICLE_LIFE_EVIDENCE_PREVIEW = 4;

export const VEHICLE_LIFE_EMPTY = {
  events: 'Aún no hay eventos. Completa una orden de servicio para abrir el historial.',
  eventsFiltered: 'Ningún evento coincide con este tipo.',
  evidences: 'Sin evidencias adjuntas',
  maintenance: 'Sin mantenimientos en programa.',
  documents:
    'SOAT, tecnomecánica y seguros se consultan en Documentos. Esta ficha no los lista: el contrato aún es MVP2.',
} as const;

/** Reexport canónico: `shared/catalog/service-type-display-name`. */
export { serviceTypeDisplayName } from '../../../shared/catalog/service-type-display-name';
