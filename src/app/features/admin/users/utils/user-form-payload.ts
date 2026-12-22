/**
 * Payload del formulario de usuario (invitación y edición de membresía).
 *
 * Único lugar que normaliza correo, nombre, teléfono y roles antes de llamar a
 * `AUTH_REPOSITORY`. `hasUserFormChanges` compara valores normalizados para
 * que espacios o mayúsculas en el correo no cuenten como cambio.
 */
import {
  normalizeEmail,
  normalizePhone,
  normalizeRequiredText,
} from '../../../../shared/forms/fleet-form-normalize';

export type UserFormStatus = 'ACTIVE' | 'INACTIVE';

export interface UserFormValue {
  fullName: string;
  email: string;
  phone: string;
  status: UserFormStatus;
  password: string;
}

export interface UserFieldsPayload {
  fullName: string;
  email: string;
  phone: string | null;
  status: UserFormStatus;
  password: string | undefined;
  roleCodes: string[];
}

export const USER_FORM_INITIAL_VALUE: UserFormValue = {
  fullName: '',
  email: '',
  phone: '',
  status: 'ACTIVE',
  password: '',
};

export const USER_NAME_MAX_LENGTH = 120;
export const USER_EMAIL_MAX_LENGTH = 254;
export const USER_PASSWORD_MIN_LENGTH = 8;

/** Rol sugerido al invitar: el de menor alcance habitual, si existe. */
export const DEFAULT_INVITE_ROLE = 'OPERATOR';

export function buildUserFieldsPayload(
  value: UserFormValue,
  roleCodes: readonly string[],
): UserFieldsPayload {
  return {
    fullName: normalizeRequiredText(value.fullName),
    email: normalizeEmail(value.email),
    phone: normalizePhone(value.phone) || null,
    status: value.status,
    password: value.password || undefined,
    roleCodes: [...new Set(roleCodes)].sort(),
  };
}

export function hasUserFormChanges(a: UserFieldsPayload, b: UserFieldsPayload): boolean {
  return (
    a.fullName !== b.fullName ||
    a.email !== b.email ||
    a.phone !== b.phone ||
    a.status !== b.status ||
    a.password !== b.password ||
    a.roleCodes.join('|') !== b.roleCodes.join('|')
  );
}
