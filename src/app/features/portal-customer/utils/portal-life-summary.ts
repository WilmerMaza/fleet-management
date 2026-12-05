/**
 * Derivados de resumen para la hoja de vida del portal (sin inventar datos).
 */
import {
  PortalCompletedService,
  PortalMaintenanceRow,
  PortalMileageSummary,
  PortalVehicleView,
} from '../../../data-access/models/portal.model';
import { PORTAL_MAINTENANCE_STATUS_LABEL } from '../constants/portal-life.constants';

export function openMaintenanceRows(rows: PortalMaintenanceRow[]): PortalMaintenanceRow[] {
  return rows.filter((m) => m.status !== 'DONE' && m.status !== 'CANCELLED');
}

export function doneMaintenanceRows(rows: PortalMaintenanceRow[]): PortalMaintenanceRow[] {
  return rows.filter((m) => m.status === 'DONE');
}

export function nextMaintenanceHint(rows: PortalMaintenanceRow[]): string | null {
  const open = openMaintenanceRows(rows);
  if (!open.length) {
    return null;
  }
  const byKm = open
    .filter((r) => r.nextDueMileage != null)
    .sort((a, b) => (a.nextDueMileage ?? 0) - (b.nextDueMileage ?? 0))[0];
  if (byKm?.nextDueMileage != null) {
    return `${byKm.nextDueMileage.toLocaleString('es-CO')} km`;
  }
  const byDate = open
    .filter((r) => r.nextDueDate)
    .sort((a, b) => (a.nextDueDate ?? '').localeCompare(b.nextDueDate ?? ''))[0];
  if (byDate?.nextDueDate) {
    return formatPortalDate(byDate.nextDueDate);
  }
  return byKm?.serviceTypeName ?? open[0]?.serviceTypeName ?? null;
}

export function lastCompletedService(
  services: PortalCompletedService[],
): PortalCompletedService | null {
  return services[0] ?? null;
}

export function lastMileageFromVehicle(vehicle: PortalVehicleView): PortalMileageSummary | null {
  return vehicle.lastMileage;
}

export function maintenanceStatusLabel(status: string): string {
  return PORTAL_MAINTENANCE_STATUS_LABEL[status] ?? status;
}

export function formatPortalDate(isoDate: string): string {
  const value = isoDate.includes('T') ? isoDate : `${isoDate}T12:00:00`;
  return new Date(value).toLocaleDateString('es-CO', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

/** Servicios completados que representan mantenimientos realizados (historial). */
export function performedServicesAsMaintenance(
  services: PortalCompletedService[],
): PortalCompletedService[] {
  return services;
}
