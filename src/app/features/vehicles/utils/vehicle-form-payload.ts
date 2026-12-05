/**
 * Valores iniciales, comparación de cambios y payload del formulario de vehículo.
 *
 * El alta envía `fleetId: null` y `status: 'ACTIVE'`. La edición no toca
 * flota ni estado (igual que Clientes: el estado cambia por Inactivar/Activar).
 *
 * Normalización (antes de API/mock):
 * - Placa: `normalizeVehiclePlate` (ABC123)
 * - Marca / combustible: valor canónico del catálogo
 * - Línea / color: espacios colapsados; color vacío → omitido
 * - Año y km: enteros ≥ 0
 *
 * Relacionados: components/vehicle-form, shared/forms/fleet-form-normalize.ts.
 */
import { Vehicle } from '../../../data-access/models';
import { normalizeVehiclePlate } from '../../../shared/forms/fleet-plate';
import {
  collapseWhitespace,
  matchCatalogOption,
  matchCatalogValue,
  normalizeNonNegativeInt,
  normalizeOptionalText,
  normalizeRequiredText,
} from '../../../shared/forms/fleet-form-normalize';
import {
  VEHICLE_BRANDS,
  VEHICLE_FORM_DEFAULTS,
  VEHICLE_FUEL_TYPES,
} from '../constants/vehicle-form.constants';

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

export function vehicleFormInitialValue(
  vehicle: Vehicle | null,
  presetCustomerId?: string | null,
): VehicleFormValue {
  return {
    customerId: vehicle?.customerId ?? presetCustomerId?.trim() ?? '',
    plate: normalizeVehiclePlate(vehicle?.plate ?? ''),
    brand: vehicle?.brand ?? '',
    line: vehicle?.line ?? '',
    year: vehicle?.year ?? VEHICLE_FORM_DEFAULTS.year,
    color: vehicle?.color ?? '',
    fuelType: vehicle?.fuelType ?? VEHICLE_FORM_DEFAULTS.fuelType,
    currentMileage: vehicle?.currentMileage ?? VEHICLE_FORM_DEFAULTS.currentMileage,
  };
}

/** Payload listo para persistir (misma función que usa el submit). */
export function buildVehicleFieldsPayload(value: VehicleFormValue): VehicleFieldsPayload {
  const fuelType = matchCatalogOption(value.fuelType, VEHICLE_FUEL_TYPES);
  const year = normalizeNonNegativeInt(value.year);
  return {
    customerId: collapseWhitespace(value.customerId),
    plate: normalizeVehiclePlate(value.plate),
    brand: matchCatalogValue(value.brand, VEHICLE_BRANDS),
    line: normalizeRequiredText(value.line),
    year: year > 0 ? year : VEHICLE_FORM_DEFAULTS.year,
    color: normalizeOptionalText(value.color),
    fuelType: fuelType || undefined,
    currentMileage: normalizeNonNegativeInt(value.currentMileage),
  };
}

export function hasVehicleFormChanges(
  initial: VehicleFormValue,
  current: VehicleFormValue,
): boolean {
  const a = buildVehicleFieldsPayload(initial);
  const b = buildVehicleFieldsPayload(current);
  return (
    a.customerId !== b.customerId ||
    a.plate !== b.plate ||
    a.brand !== b.brand ||
    a.line !== b.line ||
    a.year !== b.year ||
    (a.color ?? '') !== (b.color ?? '') ||
    (a.fuelType ?? '') !== (b.fuelType ?? '') ||
    a.currentMileage !== b.currentMileage
  );
}

export function buildVehicleCreatePayload(fields: VehicleFieldsPayload): VehicleCreatePayload {
  return {
    ...fields,
    fleetId: null,
    status: 'ACTIVE',
  };
}
