/**
 * Copy y diálogos del alta de empresa (plataforma).
 */
import type { FleetConfirmDialogData } from '../../../../shared/dialogs/fleet-confirm-dialog';

/** Confirmación al abandonar el alta con datos escritos. */
export const PLATFORM_BUSINESS_DISCARD_CONFIRM: FleetConfirmDialogData = {
  title: '¿Descartar cambios?',
  message: 'Los datos de la empresa que escribiste no se guardarán.',
  confirmLabel: 'Descartar',
  cancelLabel: 'Seguir editando',
  tone: 'danger',
};
