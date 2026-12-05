/**
 * Copy, defaults y acciones de fila del catálogo de tipos de servicio.
 */
import { FleetTableAction } from '../../../shared/table/fleet-table.models';
import { ServiceType } from '../../../data-access/models';

export const SERVICE_CATALOG_FORM_DEFAULTS = {
  code: '',
  name: '',
  category: '',
  description: '',
  price: null as number | null,
  status: 'ACTIVE' as const,
};

export const SERVICE_CATALOG_PAGE_COPY = {
  title: 'Catálogo de servicios',
  description: 'Administra los tipos de trabajo que ofrece tu taller.',
} as const;

export const SERVICE_CATALOG_FORM_COPY = {
  createTitle: 'Nuevo tipo de servicio',
  editTitle: 'Editar tipo de servicio',
  createHint: 'Define el código, el nombre y el precio de mano de obra.',
  editHint: 'Actualiza los datos del tipo. El código no se puede cambiar.',
  submit: 'Guardar tipo',
  saving: 'Guardando…',
  cancel: 'Cancelar',
  createSuccess: 'Tipo de servicio creado',
  editSuccess: 'Tipo de servicio actualizado',
  requiredError: 'Código y nombre son obligatorios.',
  createError: 'No se pudo crear el tipo de servicio',
  editError: 'No se pudo actualizar el tipo de servicio',
} as const;

export const SERVICE_CATALOG_ROW_ACTIONS = {
  edit: 'edit',
  activate: 'activate',
  deactivate: 'deactivate',
} as const;

export const SERVICE_CATALOG_EDIT_ACTION: FleetTableAction<ServiceType> = {
  id: SERVICE_CATALOG_ROW_ACTIONS.edit,
  label: 'Editar',
  icon: 'edit',
};

export const SERVICE_CATALOG_ACTIVATE_ACTION: FleetTableAction<ServiceType> = {
  id: SERVICE_CATALOG_ROW_ACTIONS.activate,
  label: 'Activar',
  icon: 'check_circle',
  visible: (row) => row.status === 'INACTIVE',
};

export const SERVICE_CATALOG_DEACTIVATE_ACTION: FleetTableAction<ServiceType> = {
  id: SERVICE_CATALOG_ROW_ACTIONS.deactivate,
  label: 'Desactivar',
  icon: 'block',
  danger: true,
  visible: (row) => row.status === 'ACTIVE',
};
