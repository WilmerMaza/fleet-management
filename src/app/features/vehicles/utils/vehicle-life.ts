/**
 * Proyección de la hoja de vida: evidencias por evento y próximo mantenimiento.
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
  MaintenanceSchedule,
  VehicleLifeHistoryItem,
  VehicleMileageLog,
} from '../../../data-access/models';
import { orderDetailPath } from '../../../core/navigation/routes';
import {
  VEHICLE_LIFE_TYPE_LABEL,
  VEHICLE_MILEAGE_SOURCE_LABEL,
  VehicleLifeEventType,
} from '../constants/vehicle-life.constants';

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
