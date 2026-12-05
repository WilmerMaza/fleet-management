/**
 * Proyección de la hoja de vida: evidencias por evento, próximo mantenimiento
 * y ficha de identificación (sidebar).
 *
 * Las evidencias son polimórficas (`attachments.entityType` + `entityId`). Se
 * asocian al ítem de historial con `relatedEntityType` / `relatedEntityId`:
 * orden → `SERVICE_ORDER`, archivo del vehículo → `ATTACHMENT`, programa →
 * `MAINTENANCE`. No se inventa el vínculo: sin esas claves el evento queda
 * sin evidencias.
 *
 * Relacionados: vehicle-life.page.ts, docs/api-contracts/08-attachments.md.
 */
import {
  Attachment,
  Customer,
  customerDisplayName,
  MaintenanceSchedule,
  Vehicle,
  VehicleLifeHistoryItem,
  VehicleMileageLog,
} from '../../../data-access/models';
import { customerDetailPath, orderDetailPath } from '../../../core/navigation/routes';
import { VEHICLE_FUEL_TYPES } from '../constants/vehicle-form.constants';
import {
  VEHICLE_LIFE_TYPE_LABEL,
  VEHICLE_MILEAGE_SOURCE_LABEL,
  VehicleLifeEventType,
} from '../constants/vehicle-life.constants';

/** Fila de la tarjeta Identificación (sidebar). */
export interface VehicleIdentityField {
  readonly id: string;
  readonly label: string;
  readonly value: string;
  /** Ligadura Material Symbols Outlined. */
  readonly icon: string;
  readonly href?: string;
  /** Cliente: fila destacada. */
  readonly primary?: boolean;
  /** VIN u otros códigos: tipografía tabular. */
  readonly mono?: boolean;
  /** Hex para pastilla de color (solo si el nombre es reconocible). */
  readonly swatch?: string;
}

/** Colores de taller frecuentes → pastilla (sin inventar si no coincide). */
const VEHICLE_COLOR_SWATCH: Readonly<Record<string, string>> = {
  blanco: '#f5f5f4',
  negro: '#1c1917',
  gris: '#78716c',
  plata: '#a8a29e',
  plateado: '#a8a29e',
  rojo: '#dc2626',
  azul: '#2563eb',
  verde: '#16a34a',
  amarillo: '#eab308',
  naranja: '#ea580c',
  cafe: '#92400e',
  café: '#92400e',
  beige: '#d6d3d1',
  dorado: '#ca8a04',
  vino: '#9f1239',
};

export interface VehicleLifeEventView {
  readonly item: VehicleLifeHistoryItem;
  readonly evidences: Attachment[];
  readonly previousMileage: number | null;
  readonly sourceLabel: string | null;
  readonly href: string | null;
}

export interface VehicleLifeKpi {
  readonly id: string;
  readonly label: string;
  readonly value: string;
  readonly hint?: string;
  readonly target?: 'history' | 'maintenance';
}

export function isImageAttachment(file: Attachment): boolean {
  return file.mimeType.toLowerCase().startsWith('image/');
}

export function attachmentsForHistoryItem(
  item: VehicleLifeHistoryItem,
  attachments: readonly Attachment[],
): Attachment[] {
  const relatedType = item.relatedEntityType;
  const relatedId = item.relatedEntityId;
  if (!relatedType || !relatedId) {
    return [];
  }
  if (relatedType === 'ATTACHMENT') {
    return attachments.filter((file) => file.id === relatedId);
  }
  if (relatedType === 'SERVICE_ORDER') {
    return attachments.filter(
      (file) => file.entityType === 'SERVICE_ORDER' && file.entityId === relatedId,
    );
  }
  if (relatedType === 'MAINTENANCE_SCHEDULE' || relatedType === 'MAINTENANCE') {
    return attachments.filter(
      (file) => file.entityType === 'MAINTENANCE' && file.entityId === relatedId,
    );
  }
  return [];
}

export function previousMileageFor(
  item: VehicleLifeHistoryItem,
  logs: readonly VehicleMileageLog[],
): number | null {
  if (item.type !== 'MILEAGE') {
    return null;
  }
  const ordered = [...logs].sort((a, b) => a.recordedAt.localeCompare(b.recordedAt));
  const index = ordered.findIndex((log) => log.id === item.id);
  if (index <= 0) {
    return null;
  }
  return ordered[index - 1].mileage;
}

export function sourceLabelFor(
  item: VehicleLifeHistoryItem,
  logs: readonly VehicleMileageLog[],
): string | null {
  if (item.type === 'MILEAGE') {
    const log = logs.find((entry) => entry.id === item.id);
    return log ? (VEHICLE_MILEAGE_SOURCE_LABEL[log.source] ?? log.source) : null;
  }
  return null;
}

export function hrefForHistoryItem(
  item: VehicleLifeHistoryItem,
  canOpenOrders: boolean,
): string | null {
  if (canOpenOrders && item.relatedEntityType === 'SERVICE_ORDER' && item.relatedEntityId) {
    return orderDetailPath(item.relatedEntityId);
  }
  return null;
}

export function toLifeEventViews(
  items: readonly VehicleLifeHistoryItem[],
  attachments: readonly Attachment[],
  logs: readonly VehicleMileageLog[],
  canOpenOrders: boolean,
): VehicleLifeEventView[] {
  return items.map((item) => ({
    item,
    evidences: attachmentsForHistoryItem(item, attachments),
    previousMileage: previousMileageFor(item, logs),
    sourceLabel: sourceLabelFor(item, logs),
    href: hrefForHistoryItem(item, canOpenOrders),
  }));
}

export function uniqueEventTypes(items: readonly VehicleLifeHistoryItem[]): VehicleLifeEventType[] {
  const seen = new Set<VehicleLifeEventType>();
  for (const item of items) {
    seen.add(item.type);
  }
  return (Object.keys(VEHICLE_LIFE_TYPE_LABEL) as VehicleLifeEventType[]).filter((type) =>
    seen.has(type),
  );
}

export function nextOpenSchedule(
  schedules: readonly MaintenanceSchedule[],
): MaintenanceSchedule | null {
  const open = schedules.filter((item) => item.status !== 'DONE' && item.status !== 'CANCELLED');
  if (!open.length) {
    return null;
  }
  const rank: Record<string, number> = { OVERDUE: 0, UPCOMING: 1, SCHEDULED: 2 };
  return [...open].sort((a, b) => {
    const byStatus = (rank[a.status] ?? 9) - (rank[b.status] ?? 9);
    if (byStatus !== 0) {
      return byStatus;
    }
    return (a.nextDueDate ?? '').localeCompare(b.nextDueDate ?? '');
  })[0];
}

export function evidenceCount(events: readonly VehicleLifeEventView[]): number {
  const ids = new Set<string>();
  for (const event of events) {
    for (const file of event.evidences) {
      ids.add(file.id);
    }
  }
  return ids.size;
}

export function fuelTypeLabel(value: string | null | undefined): string | null {
  const raw = value?.trim();
  if (!raw) {
    return null;
  }
  const known = VEHICLE_FUEL_TYPES.find((opt) => opt.value === raw);
  return known?.label ?? raw;
}

export function vehicleColorSwatch(color: string | null | undefined): string | undefined {
  const key = color?.trim().toLowerCase();
  if (!key) {
    return undefined;
  }
  return VEHICLE_COLOR_SWATCH[key];
}

/**
 * Ficha de identificación para el aside: cliente primero (enlace opcional),
 * luego atributos con icono. Omite vacíos.
 */
export function buildVehicleIdentityFields(
  vehicle: Vehicle | null,
  customer: Customer | null,
  options: { customerHref?: boolean } = {},
): VehicleIdentityField[] {
  if (!vehicle) {
    return [];
  }
  const fields: VehicleIdentityField[] = [];

  if (customer) {
    fields.push({
      id: 'customer',
      label: 'Cliente',
      value: customerDisplayName(customer),
      icon: 'person',
      primary: true,
      href: options.customerHref ? customerDetailPath(customer.id) : undefined,
    });
  }

  if (vehicle.vin) {
    fields.push({
      id: 'vin',
      label: 'VIN',
      value: vehicle.vin,
      icon: 'qr_code_2',
      mono: true,
    });
  }

  if (vehicle.year) {
    fields.push({
      id: 'year',
      label: 'Año',
      value: String(vehicle.year),
      icon: 'calendar_month',
    });
  }

  if (vehicle.color) {
    fields.push({
      id: 'color',
      label: 'Color',
      value: vehicle.color,
      icon: 'palette',
      swatch: vehicleColorSwatch(vehicle.color),
    });
  }

  const fuel = fuelTypeLabel(vehicle.fuelType);
  if (fuel) {
    fields.push({
      id: 'fuel',
      label: 'Combustible',
      value: fuel,
      icon: 'local_gas_station',
    });
  }

  if (vehicle.vehicleType) {
    fields.push({
      id: 'type',
      label: 'Tipo',
      value: vehicle.vehicleType,
      icon: 'directions_car',
    });
  }

  if (vehicle.engineCapacity) {
    fields.push({
      id: 'engine',
      label: 'Cilindrada',
      value: vehicle.engineCapacity,
      icon: 'settings',
      mono: true,
    });
  }

  return fields;
}
