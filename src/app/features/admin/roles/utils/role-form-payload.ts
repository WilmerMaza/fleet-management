/**
 * Payload del formulario de rol (alta y edición).
 *
 * Único lugar que limpia nombre/descripción y arma `permissionCodes` desde la
 * matriz antes de llamar a `ROLE_REPOSITORY`. `hasRoleFormChanges` compara
 * valores normalizados para que espacios sueltos no cuenten como cambio.
 */
import {
  normalizeOptionalText,
  normalizeRequiredText,
} from '../../../../shared/forms/fleet-form-normalize';
import { codesFromMatrix, RoleMatrixState } from './role-permission-matrix';

export interface RoleFormValue {
  name: string;
  description: string;
}

export interface RoleFieldsPayload {
  name: string;
  description: string | undefined;
  permissionCodes: string[];
}

export const ROLE_FORM_INITIAL_VALUE: RoleFormValue = { name: '', description: '' };

export const ROLE_NAME_MAX_LENGTH = 120;
export const ROLE_DESCRIPTION_MAX_LENGTH = 255;

export function buildRoleFieldsPayload(
  value: RoleFormValue,
  matrix: RoleMatrixState,
  originalCodes: readonly string[],
): RoleFieldsPayload {
  return {
    name: normalizeRequiredText(value.name),
    description: normalizeOptionalText(value.description),
    permissionCodes: [...codesFromMatrix(matrix, originalCodes)].sort(),
  };
}

export function hasRoleFormChanges(a: RoleFieldsPayload, b: RoleFieldsPayload): boolean {
  return (
    a.name !== b.name ||
    (a.description ?? '') !== (b.description ?? '') ||
    a.permissionCodes.join('|') !== b.permissionCodes.join('|')
  );
}
