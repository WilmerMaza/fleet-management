/**
 * Presentación del precio de catálogo.
 *
 * El modelo no tiene moneda. La demo usa pesos y la pantalla los muestra
 * como COP; el número guardado en la línea no cambia de divisa.
 */
export function formatCatalogPrice(value?: number | null): string {
  if (value == null || Number.isNaN(value)) {
    return 'Sin precio';
  }
  return new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    maximumFractionDigits: 0,
  }).format(value);
}

/** Formato visual. El código de moneda viaja en el dato, no en esta función. */
export function formatMoney(amountMinor: number, currencyCode: string, scale = 0): string {
  const factor = 10 ** scale;
  const major = scale === 0 ? amountMinor : amountMinor / factor;
  try {
    return new Intl.NumberFormat('es-CO', {
      style: 'currency',
      currency: currencyCode,
      minimumFractionDigits: scale,
      maximumFractionDigits: scale,
    }).format(major);
  } catch {
    return `${amountMinor} ${currencyCode}`;
  }
}
