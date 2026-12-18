/**
 * Payload de alta de empresa (plataforma): normaliza antes de API/mock.
 *
 * Obligatorio: nombre comercial + correo del administrador (invitación ADMIN).
 * Opcionales vacíos → `undefined` (no `""` al backend).
 */
import type { CreatePlatformBusinessPayload } from '../../../../data-access/models';
import {
  normalizeEmail,
  normalizeOptionalText,
  normalizePhone,
  normalizeRequiredText,
  normalizeUpperCode,
} from '../../../../shared/forms/fleet-form-normalize';

export interface PlatformBusinessFormInitialValue {
  name: string;
  legalName: string;
  taxId: string;
  email: string;
  phone: string;
  address: string;
  planCode: string;
  adminEmail: string;
}

/** Valores vacíos del alta (baseline para detectar cambios reales). */
export const PLATFORM_BUSINESS_FORM_EMPTY: PlatformBusinessFormInitialValue = {
  name: '',
  legalName: '',
  taxId: '',
  email: '',
  phone: '',
  address: '',
  planCode: '',
  adminEmail: '',
};

/**
 * Compara valores ya equivalentes al trim: escribir y borrar no cuenta como
 * cambio (no dispara confirmación de descarte).
 */
export function hasPlatformBusinessFormChanges(
  initial: PlatformBusinessFormInitialValue,
  current: PlatformBusinessFormInitialValue,
): boolean {
  return (Object.keys(initial) as (keyof PlatformBusinessFormInitialValue)[]).some(
    (key) => String(initial[key] ?? '').trim() !== String(current[key] ?? '').trim(),
  );
}

export function buildPlatformBusinessFieldsPayload(
  value: PlatformBusinessFormInitialValue,
): CreatePlatformBusinessPayload {
  const phone = normalizePhone(value.phone);
  return {
    name: normalizeRequiredText(value.name),
    legalName: normalizeOptionalText(value.legalName),
    taxId: normalizeOptionalText(value.taxId) ? normalizeUpperCode(value.taxId) : undefined,
    email: normalizeOptionalText(value.email) ? normalizeEmail(value.email) : undefined,
    phone: phone || undefined,
    address: normalizeOptionalText(value.address),
    planCode: normalizeOptionalText(value.planCode)
      ? normalizeUpperCode(value.planCode)
      : undefined,
    adminEmail: normalizeEmail(value.adminEmail),
  };
}
