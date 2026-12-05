/**
 * Máscara de precio comercial en COP (enteros, sin decimales).
 *
 * La vista muestra formato `es-CO` (`$ 45.000`); el FormControl guarda el
 * número entero listo para `normalizeOptionalMoney` / API.
 *
 * Relacionados: fleet-money.directive.ts, shared/format/catalog-price.ts.
 */

/** Solo dígitos → entero ≥ 0; vacío → `null`. */
export function parseMoneyInput(value: string): number | null {
  const digits = String(value ?? '').replace(/\D/g, '');
  if (!digits) {
    return null;
  }
  const n = Number(digits);
  return Number.isFinite(n) && n >= 0 ? n : null;
}

/** Formato visual COP sin decimales; vacío si no hay valor. */
export function formatMoneyInputDisplay(value: number | null | undefined): string {
  if (value == null || Number.isNaN(Number(value))) {
    return '';
  }
  return new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    maximumFractionDigits: 0,
  }).format(Number(value));
}
