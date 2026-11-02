/**
 * Fecha de listado sin `formatDate` de Angular (evita locale en tests).
 *
 * Relacionados: constants/orders-list.constants.ts, DECISIONS.md n.º 21.
 */
export function formatOrderDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return '—';
  }
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${date.getFullYear()} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}
