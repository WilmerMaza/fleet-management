/**
 * Secciones, campos y textos del alta y la edición de vehículo.
 *
 * La definición vive aquí para no mezclarla con listado ni hoja de vida.
 * Validación: errores por campo (`mat-error` + borde inválido), sin resumen
 * genérico. Alta y edición: `/app/vehicles/new`, `/:id/edit`.
 *
 * Marca/cliente: `fleet-search-select`. Combustible: `mat-select`.
 * Catálogos: `VEHICLE_BRANDS`, `VEHICLE_FUEL_TYPES`. Placa: `fleetPlate`.
 * Kilometraje: `fleetInteger` (miles es-CO).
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

export type VehicleFormSelectOptions = 'customers' | 'brands' | 'fuelTypes';

export interface VehicleFormField {
  name: VehicleFormFieldName;
  label: string;
  section: VehicleFormSectionId;
  /** Id del control; lo usan las pruebas y el `for` de la etiqueta. */
  id: string;
  control: 'select' | 'input' | 'search-select';
  /** Catálogo del select Material / `fleet-search-select`. */
  options?: VehicleFormSelectOptions;
  inputType?: 'text' | 'number';
  required?: boolean;
}

/** Marcas frecuentes en el mercado (LatAm / flotas ligeras y comerciales). */
export const VEHICLE_BRANDS: readonly string[] = [
  'Audi',
  'BMW',
  'BYD',
  'Chery',
  'Chevrolet',
  'Citroën',
  'DFSK',
  'Dodge',
  'Fiat',
  'Ford',
  'Foton',
  'Freightliner',
  'Great Wall',
  'Hino',
  'Honda',
  'Hyundai',
  'International',
  'Isuzu',
  'Jac',
  'Jeep',
  'Kenworth',
  'Kia',
  'Land Rover',
  'Mack',
  'Mazda',
  'Mercedes-Benz',
  'Mini',
  'Mitsubishi',
  'Nissan',
  'Peugeot',
  'Renault',
  'Seat',
  'SsangYong',
  'Subaru',
  'Suzuki',
  'Tesla',
  'Toyota',
  'Volkswagen',
  'Volvo',
];

/** Combustible canónico (valor persistido → etiqueta UI). */
export const VEHICLE_FUEL_TYPES: readonly { value: string; label: string }[] = [
  { value: 'GASOLINA', label: 'Gasolina' },
  { value: 'DIESEL', label: 'Diésel' },
  { value: 'ELECTRICO', label: 'Eléctrico' },
];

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
    control: 'search-select',
    options: 'customers',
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
    control: 'search-select',
    options: 'brands',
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
    control: 'select',
    options: 'fuelTypes',
  },
  {
    name: 'currentMileage',
    label: 'Kilometraje',
    section: 'reading',
    id: 'vehicle-mileage',
    control: 'input',
    inputType: 'text',
    required: true,
  },
];

export const VEHICLE_FORM_DEFAULTS = {
  year: 2020,
  fuelType: 'GASOLINA',
  currentMileage: 0,
} as const;

/** Mensajes de requerido por control (mismo criterio que Clientes). */
export const VEHICLE_FIELD_REQUIRED_ERRORS: Partial<Record<VehicleFormFieldName, string>> = {
  customerId: 'Selecciona el cliente.',
  plate: 'Ingresa la placa.',
  brand: 'Selecciona la marca.',
  line: 'Ingresa la línea.',
  currentMileage: 'Ingresa el kilometraje.',
};

/** Placa con valor pero formato incompleto / inválido. */
export const VEHICLE_PLATE_ERROR = 'Revisa la placa.';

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

/** Diálogo de resultado tras guardar (patrón Success — tono explícito). */
export const VEHICLE_SAVE_RESULT = {
  created: {
    title: 'Vehículo creado',
    message: 'Ya está registrado. Continúa en su hoja de vida.',
    confirmLabel: 'Ver hoja de vida',
    tone: 'success' as const,
  },
  updated: {
    title: 'Cambios guardados',
    message: 'Actualizamos los datos del vehículo.',
    confirmLabel: 'Ver hoja de vida',
    tone: 'success' as const,
  },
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
  tone: 'danger',
};
