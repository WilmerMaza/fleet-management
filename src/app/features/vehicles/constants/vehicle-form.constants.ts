/**
 * Secciones, campos y textos del alta y la edición de vehículo.
 *
 * La definición vive aquí para no mezclarla con listado ni hoja de vida. No
 * hay mensajes por campo: el único texto de validación es el resumen ya
 * existente. Alta y edición son páginas (`/app/vehicles/new`, `/:id/edit`).
 *
 * Relacionados: components/vehicle-form, vehicle-form.page.ts,
 * utils/vehicle-form-payload.ts, VEHICLES_SPEC.md.
 */
import { FleetConfirmDialogData } from '../../../shared/dialogs/fleet-confirm-dialog';

export type VehicleFormSectionId = 'assignment' | 'description' | 'reading';

export type VehicleFormFieldName =
  'customerId' | 'plate' | 'brand' | 'line' | 'year' | 'color' | 'fuelType' | 'currentMileage';

export interface VehicleFormSection {
  id: VehicleFormSectionId;
  title: string;
  description: string;
}

export interface VehicleFormField {
  name: VehicleFormFieldName;
  label: string;
  section: VehicleFormSectionId;
  /** Id del control; lo usan las pruebas y el `for` de la etiqueta. */
  id: string;
  control: 'select' | 'input';
  inputType?: 'text' | 'number';
  required?: boolean;
}

export const VEHICLE_FORM_SECTIONS: readonly VehicleFormSection[] = [
  {
    id: 'assignment',
    title: 'Asignación',
    description: 'Cliente al que pertenece y placa con la que se busca.',
  },
  {
    id: 'description',
    title: 'Descripción',
    description: 'Marca y línea son el nombre que muestra el listado.',
  },
  {
    id: 'reading',
    title: 'Lectura',
    description: 'Kilometraje actual del vehículo.',
  },
];

export const VEHICLE_FORM_FIELDS: readonly VehicleFormField[] = [
  {
    name: 'customerId',
    label: 'Cliente',
    section: 'assignment',
    id: 'vehicle-customer',
    control: 'select',
    required: true,
  },
  {
    name: 'plate',
    label: 'Placa',
    section: 'assignment',
    id: 'vehicle-plate',
    control: 'input',
    required: true,
  },
  {
    name: 'brand',
    label: 'Marca',
    section: 'description',
    id: 'vehicle-brand',
    control: 'input',
    required: true,
  },
  {
    name: 'line',
    label: 'Línea',
    section: 'description',
    id: 'vehicle-line',
    control: 'input',
    required: true,
  },
  {
    name: 'year',
    label: 'Año',
    section: 'description',
    id: 'vehicle-year',
    control: 'input',
    inputType: 'number',
  },
  {
    name: 'color',
    label: 'Color',
    section: 'description',
    id: 'vehicle-color',
    control: 'input',
  },
  {
    name: 'fuelType',
    label: 'Combustible',
    section: 'description',
    id: 'vehicle-fuel',
    control: 'input',
  },
  {
    name: 'currentMileage',
    label: 'Kilometraje',
    section: 'reading',
    id: 'vehicle-mileage',
    control: 'input',
    inputType: 'number',
    required: true,
  },
];

export const VEHICLE_FORM_DEFAULTS = {
  year: 2020,
  fuelType: 'GASOLINA',
  currentMileage: 0,
} as const;

export const VEHICLE_FORM_INVALID_MESSAGE = 'Completa cliente, placa, marca, línea y kilometraje.';

export const VEHICLE_SAVE_ERROR =
  'No se pudo guardar el vehículo. Revisa los datos e intenta de nuevo.';

export const VEHICLE_STATUS_ERROR =
  'No se pudo actualizar el estado del vehículo. Intenta de nuevo.';

export const VEHICLE_LOAD_ERROR = 'No se pudo cargar el vehículo.';

export const VEHICLE_NOT_FOUND_LABEL = 'No encontrado';
export const VEHICLE_NOT_FOUND_TITLE = 'Vehículo no encontrado · KONTI';
export const VEHICLE_LOAD_RETRY_LABEL = 'Volver a intentar si fue un fallo de conexión';

export const VEHICLE_TOASTS = {
  created: 'Vehículo creado',
  updated: 'Vehículo actualizado',
  deactivated: 'Vehículo inactivado',
  activated: 'Vehículo activado',
} as const;

export const VEHICLE_FORM_PAGE_COPY = {
  create: {
    title: 'Nuevo vehículo',
    description: 'Registra un vehículo activo de un cliente.',
    submitLabel: 'Crear vehículo',
  },
  edit: {
    title: 'Editar vehículo',
    submitLabel: 'Guardar cambios',
  },
} as const;

/** Misma confirmación que Clientes: solo si el formulario tiene cambios. */
export const VEHICLE_DISCARD_CONFIRM: FleetConfirmDialogData = {
  title: '¿Descartar cambios?',
  message: 'Los datos que escribiste no se guardarán.',
  confirmLabel: 'Descartar',
  cancelLabel: 'Seguir editando',
  danger: true,
};
