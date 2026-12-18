/**
 * Valor inicial, payload y detección de cambios del formulario de marca.
 *
 * `buildBrandingFieldsPayload` es el único punto que limpia datos antes del
 * PUT: nombre colapsado (vacío → `undefined`, el API lo guarda como `null`)
 * y colores en `#RRGGBB` mayúsculas. El contraste se valida aquí también
 * para bloquear el envío antes del 422 del API.
 */
import {
  BrandContrastIssue,
  KONTI_BRAND_COLORS,
  brandContrastIssues,
} from '../../../../core/branding/brand-palette';
import { BusinessBranding, UpdateBusinessBrandingPayload } from '../../../../data-access/models';
import {
  BRAND_ASSET_ACCEPT,
  BRAND_ASSET_FILE_ERRORS,
  BRAND_ASSET_MAX_BYTES,
} from '../constants/branding-form.constants';
import {
  normalizeHexColorInput,
  normalizeOptionalText,
} from '../../../../shared/forms/fleet-form-normalize';

export interface BrandingFormValue {
  displayName: string;
  primaryColor: string;
  accentColor: string;
  sidebarColor: string;
}

export function brandingFormInitialValue(branding: BusinessBranding | null): BrandingFormValue {
  return {
    displayName: branding?.displayName ?? '',
    primaryColor: branding?.primaryColor ?? KONTI_BRAND_COLORS.primaryColor,
    accentColor: branding?.accentColor ?? KONTI_BRAND_COLORS.accentColor,
    sidebarColor: branding?.sidebarColor ?? KONTI_BRAND_COLORS.sidebarColor,
  };
}

export function buildBrandingFieldsPayload(
  value: BrandingFormValue,
): UpdateBusinessBrandingPayload {
  return {
    displayName: normalizeOptionalText(value.displayName),
    primaryColor: normalizeHexColorInput(value.primaryColor),
    accentColor: normalizeHexColorInput(value.accentColor),
    sidebarColor: normalizeHexColorInput(value.sidebarColor),
  };
}

export function hasBrandingFormChanges(
  initial: BrandingFormValue,
  current: BrandingFormValue,
): boolean {
  const a = buildBrandingFieldsPayload(initial);
  const b = buildBrandingFieldsPayload(current);
  return (
    a.displayName !== b.displayName ||
    a.primaryColor !== b.primaryColor ||
    a.accentColor !== b.accentColor ||
    a.sidebarColor !== b.sidebarColor
  );
}

/** Problemas de contraste; vacío si algún color aún no es un hex válido. */
export function brandingFormContrastIssues(value: BrandingFormValue): BrandContrastIssue[] {
  const payload = buildBrandingFieldsPayload(value);
  if (!payload.primaryColor || !payload.accentColor || !payload.sidebarColor) {
    return [];
  }
  return brandContrastIssues(payload);
}

/** Validación previa a la subida; el API vuelve a validar el contenido real. */
export function brandAssetFileError(file: Pick<File, 'type' | 'size'>): string | null {
  if (!BRAND_ASSET_ACCEPT.split(',').includes(file.type)) {
    return BRAND_ASSET_FILE_ERRORS.type;
  }
  if (file.size > BRAND_ASSET_MAX_BYTES) {
    return BRAND_ASSET_FILE_ERRORS.size;
  }
  return null;
}
