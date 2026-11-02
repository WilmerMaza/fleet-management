/**
 * Aritmética comercial en enteros.
 *
 * El catálogo guarda el precio como `number` entero en la moneda de la
 * empresa. La venta copia ese entero y no vuelve a multiplicar con flotantes:
 * la cantidad vive en milésimas y el dinero en unidades menores.
 */
export const QUANTITY_SCALE = 1000;

export function decimalToMillis(raw: number | string): number {
  const text = String(raw).trim().replace(',', '.');
  if (!/^\d+(\.\d{1,3})?$/.test(text)) {
    throw new Error('La cantidad admite hasta 3 decimales y debe ser mayor que cero');
  }
  const [whole, frac = ''] = text.split('.');
  const millis = Number(whole) * QUANTITY_SCALE + Number(frac.padEnd(3, '0'));
  if (!Number.isSafeInteger(millis) || millis <= 0) {
    throw new Error('La cantidad no es válida');
  }
  return millis;
}

export function numberToMillis(value: number): number {
  if (!Number.isFinite(value)) {
    throw new Error('La cantidad de inventario no es válida');
  }
  const text = value.toString();
  if (text.includes('e') || text.includes('E')) {
    throw new Error('La cantidad de inventario está fuera de rango');
  }
  return decimalToMillis(text);
}

export function millisToDecimal(millis: number): string {
  const sign = millis < 0 ? '-' : '';
  const abs = Math.abs(millis);
  const whole = Math.trunc(abs / QUANTITY_SCALE);
  const frac = String(abs % QUANTITY_SCALE)
    .padStart(3, '0')
    .replace(/0+$/, '');
  return frac ? `${sign}${whole}.${frac}` : `${sign}${whole}`;
}

export function assertMinor(value: number, label: string): number {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new Error(`${label} debe ser un entero de la moneda, sin decimales flotantes`);
  }
  return value;
}

export function lineGrossMinor(quantityMillis: number, unitPriceMinor: number): number {
  assertMinor(unitPriceMinor, 'El precio');
  if (!Number.isSafeInteger(quantityMillis) || quantityMillis <= 0) {
    throw new Error('La cantidad no es válida');
  }
  const product = quantityMillis * unitPriceMinor;
  if (!Number.isSafeInteger(product) || product % QUANTITY_SCALE !== 0) {
    throw new Error('El valor de la línea no cabe en la moneda sin fracciones');
  }
  return product / QUANTITY_SCALE;
}

export interface PricedLine {
  quantityMillis: number;
  unitPriceMinor: number;
  discountMinor: number;
}

export interface LineAmounts {
  grossMinor: number;
  discountMinor: number;
  taxableBaseMinor: number;
  /** Cero mientras no exista una tarifa configurada. No es un impuesto calculado. */
  taxAmountMinor: number;
  lineTotalMinor: number;
  taxConfigured: false;
}

export function priceLine(line: PricedLine): LineAmounts {
  const grossMinor = lineGrossMinor(line.quantityMillis, line.unitPriceMinor);
  const discountMinor = assertMinor(line.discountMinor, 'El descuento');
  if (discountMinor > grossMinor) {
    throw new Error('El descuento no puede superar el valor de la línea');
  }
  const taxableBaseMinor = grossMinor - discountMinor;
  return {
    grossMinor,
    discountMinor,
    taxableBaseMinor,
    taxAmountMinor: 0,
    lineTotalMinor: taxableBaseMinor,
    taxConfigured: false,
  };
}

export function sumMinor(values: readonly number[]): number {
  return values.reduce((total, value) => {
    const next = total + value;
    if (!Number.isSafeInteger(next)) {
      throw new Error('El total de la venta es demasiado grande');
    }
    return next;
  }, 0);
}
