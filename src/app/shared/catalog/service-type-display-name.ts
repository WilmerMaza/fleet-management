/**
 * Etiqueta de taller para un código de tipo de servicio.
 *
 * Prioriza el nombre del catálogo; si falta, humaniza `SNAKE_CASE`.
 * Solo presentación: no altera el dominio.
 */
export function serviceTypeDisplayName(
  code: string,
  catalogByCode: ReadonlyMap<string, string>,
): string {
  const trimmed = code.trim();
  if (!trimmed) {
    return code;
  }
  const fromCatalog = catalogByCode.get(trimmed) ?? catalogByCode.get(trimmed.toUpperCase());
  if (fromCatalog) {
    return fromCatalog;
  }
  return trimmed
    .toLowerCase()
    .split('_')
    .filter(Boolean)
    .map((part, i) => (i === 0 ? part.charAt(0).toUpperCase() + part.slice(1) : part))
    .join(' ');
}
