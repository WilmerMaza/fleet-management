/**
 * Máscara de enteros ≥ 0 con miles `es-CO` (p. ej. kilometraje).
 *
 * Vista: `45.000`. FormControl: `number | null` (sin el string formateado).
 *
 * Relacionados: fleet-integer.directive.ts, fleet-money.ts (misma idea sin `$`).
 */

/** Solo dígitos → entero ≥ 0; vacío → `null`. */
export function parseIntegerInput(value: string): number | null {
  const digits = String(value ?? '').replace(/\D/g, '');
  if (!digits) {
    return null;
  }
  const n = Number(digits);
  return Number.isFinite(n) && n >= 0 ? n : null;
}

/** Formato visual con separador de miles; vacío si no hay valor. */
export function formatIntegerInputDisplay(value: number | null | undefined): string {
  if (value == null || Number.isNaN(Number(value))) {
    return '';
  }
  return new Intl.NumberFormat('es-CO', {
    maximumFractionDigits: 0,
  }).format(Number(value));
}
