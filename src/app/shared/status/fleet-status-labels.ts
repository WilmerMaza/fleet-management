/**
 * Etiquetas en español para enums de dominio — UI únicamente.
 */
import type {
  InventoryMovementType,
  MaintenanceRuleType,
  MaintenanceScheduleStatus,
  ServiceOrderStatus,
} from '../../data-access/models';

export const SERVICE_ORDER_STATUS_LABEL: Record<ServiceOrderStatus, string> = {
  DRAFT: 'Borrador',
  OPEN: 'Abierta',
  IN_PROGRESS: 'En progreso',
  COMPLETED: 'Completada',
  CANCELLED: 'Cancelada',
};

export const MAINTENANCE_STATUS_LABEL: Record<MaintenanceScheduleStatus, string> = {
  SCHEDULED: 'Programado',
  UPCOMING: 'Próximo',
  OVERDUE: 'Vencido',
  DONE: 'Hecho',
  CANCELLED: 'Cancelado',
};

export const MAINTENANCE_RULE_LABEL: Record<MaintenanceRuleType, string> = {
  MILEAGE: 'Solo kilometraje',
  TIME: 'Solo tiempo',
  WHICHEVER_FIRST: 'Lo que ocurra primero',
  CUSTOM: 'Personalizada',
};

export const INVENTORY_MOVEMENT_LABEL: Record<InventoryMovementType, string> = {
  ENTRY: 'Entrada',
  EXIT: 'Salida',
  ADJUSTMENT: 'Ajuste',
  RETURN: 'Devolución',
  TRANSFER: 'Transferencia',
};

export type FleetBadgeTone = 'ok' | 'warn' | 'danger' | 'info' | 'muted' | 'neutral';

export function serviceOrderStatusTone(status: ServiceOrderStatus): FleetBadgeTone {
  switch (status) {
    case 'COMPLETED':
      return 'ok';
    case 'CANCELLED':
      return 'danger';
    case 'IN_PROGRESS':
    case 'OPEN':
      return 'warn';
    default:
      return 'muted';
  }
}

export function maintenanceStatusTone(status: MaintenanceScheduleStatus): FleetBadgeTone {
  switch (status) {
    case 'SCHEDULED':
    case 'DONE':
      return 'ok';
    case 'UPCOMING':
      return 'warn';
    case 'OVERDUE':
    case 'CANCELLED':
      return 'danger';
    default:
      return 'muted';
  }
}

export function inventoryMovementTone(type: InventoryMovementType): FleetBadgeTone {
  switch (type) {
    case 'ENTRY':
    case 'RETURN':
      return 'ok';
    case 'EXIT':
      return 'danger';
    case 'ADJUSTMENT':
      return 'info';
    case 'TRANSFER':
    default:
      return 'muted';
  }
}

export function labelOrRaw(map: Record<string, string>, value: string): string {
  return map[value] ?? value;
}
