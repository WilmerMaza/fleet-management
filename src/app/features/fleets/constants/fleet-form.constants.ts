/**
 * Copys del alta, edición y estados de una flota.
 *
 * Relacionados: fleet-form.page.ts, fleet-detail.page.ts, fleet-actions.service.ts.
 */
import { FleetConfirmDialogData } from '../../../shared/dialogs/fleet-confirm-dialog';

export const FLEET_FORM_PAGE_COPY = {
  create: {
    title: 'Nueva flota',
    description: 'Agrupa vehículos de un cliente empresa.',
    submitLabel: 'Crear flota',
  },
  edit: {
    title: 'Editar flota',
    submitLabel: 'Guardar cambios',
  },
} as const;

export const FLEET_FORM_INVALID_MESSAGE = 'Completa cliente y nombre de la flota.';
export const FLEET_SAVE_ERROR = 'No se pudo guardar la flota.';
export const FLEET_LOAD_ERROR = 'No se pudo cargar la flota.';
export const FLEET_NOT_FOUND_LABEL = 'No encontrada';
export const FLEET_NOT_FOUND_TITLE = 'Flota no disponible · KONTI';
export const FLEET_LOAD_RETRY_LABEL = 'Reintentar';
export const FLEET_STATUS_ERROR = 'No se pudo cambiar el estado de la flota.';
export const FLEET_ASSIGN_ERROR = 'No se pudo asignar el vehículo.';
export const FLEET_UNASSIGN_ERROR = 'No se pudo quitar el vehículo de la flota.';
export const FLEET_VEHICLES_LOAD_ERROR = 'No se pudieron cargar los vehículos de la flota.';
export const FLEET_ASSIGN_PICKER_PAGE_SIZE = 100;
export const FLEET_DETAIL_VEHICLES_PAGE_SIZE = 25;

export const FLEET_TOASTS = {
  created: 'Flota creada',
  updated: 'Flota actualizada',
  deactivated: 'Flota inactivada',
  activated: 'Flota activada',
  assigned: 'Vehículo asignado a la flota',
  unassigned: 'Vehículo quitado de la flota',
} as const;

export const FLEET_DISCARD_CONFIRM: FleetConfirmDialogData = {
  title: '¿Descartar cambios?',
  message: 'Los datos que escribiste no se guardarán.',
  confirmLabel: 'Descartar',
  cancelLabel: 'Seguir editando',
  tone: 'danger',
};
