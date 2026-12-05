/**
 * Niveles de existencia para indicadores y filtros de inventario.
 *
 * - Disponible: stock > mínimo
 * - Stock bajo: stock > 0 y stock ≤ mínimo
 * - Agotado: stock ≤ 0
 *
 * Compatible con decimales del API (`Decimal(14,3)` → number en el front).
 */
import { Product } from '../../../data-access/models';
import { formatCatalogPrice } from '../../../shared/format/catalog-price';
import { FleetBadgeTone } from '../../../shared/status/fleet-status-labels';

export type ProductStockLevel = 'available' | 'low' | 'out';

export function productStockLevel(product: Product): ProductStockLevel {
  if (product.stock <= 0) {
    return 'out';
  }
  if (product.stock <= product.minStock) {
    return 'low';
  }
  return 'available';
}

export function productStockLevelLabel(level: ProductStockLevel): string {
  switch (level) {
    case 'available':
      return 'Disponible';
    case 'low':
      return 'Stock bajo';
    case 'out':
      return 'Agotado';
  }
}

export function productStockLevelTone(level: ProductStockLevel): FleetBadgeTone {
  switch (level) {
    case 'available':
      return 'ok';
    case 'low':
      return 'warn';
    case 'out':
      return 'danger';
  }
}

/** Precio de venta en listados; vacío → «Sin definir» (neutral). */
export function formatProductSalePrice(price?: number | null): string {
  if (price == null || Number.isNaN(price)) {
    return 'Sin definir';
  }
  return formatCatalogPrice(price);
}

export function countProductsByStockLevel(products: readonly Product[]): {
  total: number;
  low: number;
  out: number;
} {
  let low = 0;
  let out = 0;
  for (const product of products) {
    const level = productStockLevel(product);
    if (level === 'low') {
      low += 1;
    } else if (level === 'out') {
      out += 1;
    }
  }
  return { total: products.length, low, out };
}
