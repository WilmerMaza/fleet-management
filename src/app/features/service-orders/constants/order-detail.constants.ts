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

/**
 * Modo vista vs ciclo de vida (no mezclar copy):
 * - Editar = borrador local (Guardar / Cancelar).
 * - Iniciar ejecución / Completar / Cancelar orden = estado de la orden.
 */
export const ORDER_ENTER_WORK_OPEN = 'Editar orden';
export const ORDER_ENTER_WORK_PROGRESS = 'Editar orden';
export const ORDER_SAVE_WORK = 'Guardar';
export const ORDER_CANCEL_EDIT = 'Cancelar';
export const ORDER_WORK_SAVED_TITLE = 'Cambios guardados';
export const ORDER_WORK_SAVED_MESSAGE = 'La orden se actualizó correctamente.';

/** Misma confirmación que formularios (clientes / vehículos). */
export const ORDER_DISCARD_EDIT: FleetConfirmDialogData = {
  title: '¿Descartar cambios?',
  message: 'Los datos que escribiste no se guardarán.',
  confirmLabel: 'Descartar',
  cancelLabel: 'Seguir editando',
  tone: 'danger',
};

export const ORDER_CANCEL_CONFIRM: FleetConfirmDialogData = {
  title: 'Cancelar orden',
  message: 'La orden quedará cancelada y no se podrá reabrir desde esta pantalla.',
  confirmLabel: 'Cancelar orden',
  tone: 'danger',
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
        { to: 'CANCELLED', label: 'Cancelar orden', danger: true },
      ];
    case 'OPEN':
      return [
        { to: 'IN_PROGRESS', label: 'Iniciar ejecución' },
        { to: 'COMPLETED', label: 'Completar', complete: true },
        { to: 'CANCELLED', label: 'Cancelar orden', danger: true },
      ];
    case 'IN_PROGRESS':
      return [
        { to: 'COMPLETED', label: 'Completar', complete: true },
        { to: 'CANCELLED', label: 'Cancelar orden', danger: true },
      ];
    default:
      return [];
  }
}
