/**
 * Normalización de datos de formularios KONTI antes de persistir.
 *
 * Regla: la UI puede ser flexible; el payload hacia API/mock va limpio
 * (sin espacios basura, códigos en mayúsculas, emails en minúsculas, etc.).
 * Usar siempre desde `build*FieldsPayload` de cada feature.
 *
 * Relacionados: fleet-plate.ts, DESIGN_PLAYBOOK §5.
 */
import { normalizeHexColor } from '../../core/branding/brand-palette';

/** Recorta y colapsa espacios internos. */
export function collapseWhitespace(value: string): string {
  return value.trim().replace(/\s+/g, ' ');
}

/** Texto obligatorio limpio. */
export function normalizeRequiredText(value: string): string {
  return collapseWhitespace(value);
}

/**
 * Etiqueta en mayúsculas conservando espacios entre palabras.
 * Distinto de `normalizeUpperCode` (que elimina espacios).
 * Ej.: `CAMBIO DE FILTRO Motor` → `CAMBIO DE FILTRO MOTOR`.
 */
export function normalizeUpperText(value: string): string {
  return collapseWhitespace(value).toLocaleUpperCase('es');
}

/** Vacío → `undefined` (omite el campo en PATCH/alta parcial). */
export function normalizeOptionalText(value: string | null | undefined): string | undefined {
  const cleaned = collapseWhitespace(String(value ?? ''));
  return cleaned || undefined;
}

/** Correo: trim + minúsculas. */
export function normalizeEmail(value: string): string {
  return collapseWhitespace(value).toLowerCase();
}

/**
 * Teléfono: conserva `+` inicial y dígitos; elimina el resto.
 * Ej.: `+57 300 123 4567` → `+573001234567`.
 */
export function normalizePhone(value: string): string {
  const trimmed = collapseWhitespace(value);
  const hasPlus = trimmed.startsWith('+');
  const digits = trimmed.replace(/\D/g, '');
  if (!digits) {
    return '';
  }
  return hasPlus ? `+${digits}` : digits;
}

/** Códigos (documento, NIT, SKU): mayúsculas sin espacios. */
export function normalizeUpperCode(value: string): string {
  return collapseWhitespace(value).toUpperCase().replace(/\s+/g, '');
}

/** Entero ≥ 0; valores inválidos → 0. */
export function normalizeNonNegativeInt(value: unknown): number {
  const n = Math.trunc(Number(value));
  return Number.isFinite(n) && n >= 0 ? n : 0;
}

/**
 * Monto ≥ 0 con hasta 2 decimales (precio comercial).
 * Vacío / null → `undefined` (opcional). Negativos o no numéricos → `undefined`
 * (la validación del form debe bloquear el envío).
 */
export function normalizeOptionalMoney(value: unknown): number | undefined {
  if (value === '' || value == null) {
    return undefined;
  }
  const n = Number(value);
  if (!Number.isFinite(n) || n < 0) {
    return undefined;
  }
  return Math.round(n * 100) / 100;
}

/**
 * Coincide con un catálogo ignorando mayúsculas; si no hay match, devuelve
 * el texto limpio (permite valores legacy fuera de lista).
 */
export function matchCatalogValue(value: string, catalog: readonly string[]): string {
  const cleaned = collapseWhitespace(value);
  if (!cleaned) {
    return '';
  }
  const found = catalog.find(
    (item) => item.toLocaleLowerCase('es') === cleaned.toLocaleLowerCase('es'),
  );
  return found ?? cleaned;
}

/**
 * Coincide `value` o `label` de opciones `{ value, label }`.
 * Devuelve el `value` canónico del catálogo.
 */
export function matchCatalogOption(
  value: string,
  options: readonly { value: string; label: string }[],
): string {
  const cleaned = collapseWhitespace(value);
  if (!cleaned) {
    return '';
  }
  const q = cleaned.toLocaleLowerCase('es');
  const found = options.find(
    (opt) => opt.value.toLocaleLowerCase('es') === q || opt.label.toLocaleLowerCase('es') === q,
  );
  return found?.value ?? cleaned;
}

/** Color hex → `#RRGGBB` en mayúsculas; inválido → `''`. */
export function normalizeHexColorInput(value: string): string {
  return normalizeHexColor(value) ?? '';
}
