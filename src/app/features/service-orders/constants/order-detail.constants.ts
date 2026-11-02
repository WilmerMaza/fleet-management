/**
 * Copy y acciones de la ficha de orden.
 *
 * Relacionados: order-detail.page.ts, ORDERS_SPEC.md.
 */
import { ServiceOrderStatus } from '../../../data-access/models';
import { FleetConfirmDialogData } from '../../../shared/dialogs/fleet-confirm-dialog';

export const ORDER_LOAD_ERROR = 'No se pudo cargar la orden. Intenta de nuevo.';
export const ORDER_INVALID_ID = 'Identificador de orden no válido.';
export const ORDER_OBSERVATIONS_SAVED = 'Observaciones guardadas.';
export const ORDER_EVIDENCE_SAVED = 'Evidencia guardada.';
export const ORDER_EVIDENCE_FAILED = 'No se pudo guardar el archivo. Reintenta.';
export const ORDER_STATUS_FAILED = 'No se pudo cambiar el estado.';

export const ORDER_CANCEL_CONFIRM: FleetConfirmDialogData = {
  title: 'Cancelar orden',
  message: 'La orden quedará cancelada y no se podrá reabrir desde esta pantalla.',
  confirmLabel: 'Cancelar orden',
  danger: true,
};

export interface OrderStatusAction {
  readonly to: ServiceOrderStatus;
  readonly label: string;
  readonly complete?: boolean;
  readonly danger?: boolean;
}

export function orderStatusActions(status: ServiceOrderStatus): readonly OrderStatusAction[] {
  switch (status) {
    case 'DRAFT':
      return [
        { to: 'OPEN', label: 'Abrir orden' },
        { to: 'CANCELLED', label: 'Cancelar', danger: true },
      ];
    case 'OPEN':
      return [
        { to: 'IN_PROGRESS', label: 'Iniciar trabajo' },
        { to: 'COMPLETED', label: 'Completar', complete: true },
        { to: 'CANCELLED', label: 'Cancelar', danger: true },
      ];
    case 'IN_PROGRESS':
      return [
        { to: 'COMPLETED', label: 'Completar', complete: true },
        { to: 'CANCELLED', label: 'Cancelar', danger: true },
      ];
    default:
      return [];
  }
}
