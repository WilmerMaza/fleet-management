/**
 * Valores iniciales, comparación de cambios y payload del formulario de vehículo.
 *
 * El alta envía `fleetId: null` y `status: 'ACTIVE'`. La edición no toca
 * flota ni estado (igual que Clientes: el estado cambia por Inactivar/Activar).
 * El color vacío no se manda. El kilometraje y el año salen como número.
 *
 * Relacionados: components/vehicle-form, constants/vehicle-form.constants.ts.
 */
import { Vehicle } from '../../../data-access/models';
import { VEHICLE_FORM_DEFAULTS } from '../constants/vehicle-form.constants';

export interface VehicleFormValue {
  customerId: string;
  plate: string;
  brand: string;
  line: string;
  year: number;
  color: string;
  fuelType: string;
  currentMileage: number;
}

export type VehicleFieldsPayload = Pick<
  Vehicle,
  'customerId' | 'plate' | 'brand' | 'line' | 'year' | 'currentMileage'
> &
  Partial<Pick<Vehicle, 'color' | 'fuelType'>>;

export type VehicleCreatePayload = Omit<Vehicle, 'id' | 'businessId' | 'createdAt' | 'updatedAt'>;

/** Lo que emite el formulario al enviarse con datos válidos. */
export interface VehicleFormSubmit {
  readonly fields: VehicleFieldsPayload;
  /** `false` si los valores coinciden con los iniciales. */
  readonly changed: boolean;
}

export function vehicleFormInitialValue(vehicle: Vehicle | null): VehicleFormValue {
  return {
    customerId: vehicle?.customerId ?? '',
    plate: vehicle?.plate ?? '',
    brand: vehicle?.brand ?? '',
    line: vehicle?.line ?? '',
    year: vehicle?.year ?? VEHICLE_FORM_DEFAULTS.year,
    color: vehicle?.color ?? '',
    fuelType: vehicle?.fuelType ?? VEHICLE_FORM_DEFAULTS.fuelType,
    currentMileage: vehicle?.currentMileage ?? VEHICLE_FORM_DEFAULTS.currentMileage,
  };
}

export function hasVehicleFormChanges(
  initial: VehicleFormValue,
  current: VehicleFormValue,
): boolean {
  return (
    initial.customerId !== current.customerId ||
    initial.plate.trim() !== current.plate.trim() ||
    initial.brand.trim() !== current.brand.trim() ||
    initial.line.trim() !== current.line.trim() ||
    Number(initial.year) !== Number(current.year) ||
    initial.color.trim() !== current.color.trim() ||
    initial.fuelType.trim() !== current.fuelType.trim() ||
    Number(initial.currentMileage) !== Number(current.currentMileage)
  );
}

export function buildVehicleFieldsPayload(value: VehicleFormValue): VehicleFieldsPayload {
  return {
    customerId: value.customerId,
    plate: value.plate.trim(),
    brand: value.brand.trim(),
    line: value.line.trim(),
    year: Number(value.year),
    color: value.color.trim() || undefined,
    fuelType: value.fuelType.trim(),
    currentMileage: Number(value.currentMileage),
  };
}

export function buildVehicleCreatePayload(fields: VehicleFieldsPayload): VehicleCreatePayload {
  return {
    ...fields,
    fleetId: null,
    status: 'ACTIVE',
  };
}
