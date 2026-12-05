/**
 * Formatos de fecha de la UI KONTI.
 *
 * Formato numérico día/mes/año (es-CO) para todas las tablas, detalles e
 * historiales: no depende de nombres de mes ni de abreviaturas del locale y
 * se lee igual en cualquier pantalla (DECISIONS.md n.º 21, IT-1).
 *
 * Uso: `{{ value | date: FLEET_DATE_TIME_FORMAT }}` o `DatePipe.transform`.
 * Para API / inputs: `toIsoDateLocal` (evita el desfase de `toISOString()`).
 */
export const FLEET_DATE_FORMAT = 'dd/MM/yyyy';
export const FLEET_DATE_TIME_FORMAT = 'dd/MM/yyyy HH:mm';

/** `YYYY-MM-DD` en zona local, o `null` si no hay fecha válida. */
export function toIsoDateLocal(value: Date | string | null | undefined): string | null {
  if (value == null || value === '') {
    return null;
  }
  if (typeof value === 'string') {
    const trimmed = value.trim();
    return /^\d{4}-\d{2}-\d{2}/.test(trimmed) ? trimmed.slice(0, 10) : null;
  }
  if (Number.isNaN(value.getTime())) {
    return null;
  }
  const y = value.getFullYear();
  const m = String(value.getMonth() + 1).padStart(2, '0');
  const d = String(value.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** Texto `dd/mm/aaaa` para resúmenes; vacío si no hay fecha. */
export function formatFleetDateDisplay(value: Date | string | null | undefined): string {
  const iso = toIsoDateLocal(value);
  if (!iso) {
    return '';
  }
  const [y, m, d] = iso.split('-');
  return `${d}/${m}/${y}`;
}
