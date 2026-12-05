/**
 * Valores iniciales, comparación y payload del formulario de flota.
 *
 * El alta envía `status: 'ACTIVE'`. La edición no toca estado ni cliente
 * (el estado cambia por Inactivar/Activar; el cliente no se reasigna).
 *
 * Relacionados: components/fleet-form, fleet-form.page.ts.
 */
import { Fleet } from '../../../data-access/models';
import {
  collapseWhitespace,
  normalizeOptionalText,
  normalizeRequiredText,
} from '../../../shared/forms/fleet-form-normalize';

export interface FleetFormValue {
  customerId: string;
  name: string;
  description: string;
}

export type FleetFieldsPayload = Pick<Fleet, 'customerId' | 'name'> &
  Partial<Pick<Fleet, 'description'>>;

export interface FleetFormSubmit {
  readonly fields: FleetFieldsPayload;
  readonly changed: boolean;
}

export function fleetFormInitialValue(fleet: Fleet | null): FleetFormValue {
  return {
    customerId: fleet?.customerId ?? '',
    name: fleet?.name ?? '',
    description: fleet?.description ?? '',
  };
}

export function hasFleetFormChanges(initial: FleetFormValue, current: FleetFormValue): boolean {
  return (
    initial.customerId !== current.customerId ||
    initial.name.trim() !== current.name.trim() ||
    initial.description.trim() !== current.description.trim()
  );
}

export function buildFleetFieldsPayload(value: FleetFormValue): FleetFieldsPayload {
  return {
    customerId: collapseWhitespace(value.customerId),
    name: normalizeRequiredText(value.name),
    description: normalizeOptionalText(value.description),
  };
}
