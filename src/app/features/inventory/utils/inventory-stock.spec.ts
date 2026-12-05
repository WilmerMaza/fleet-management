import { describe, expect, it } from 'vitest';
import { Product } from '../../../data-access/models';
import {
  countProductsByStockLevel,
  formatProductSalePrice,
  productStockLevel,
} from './inventory-stock';

function product(partial: Partial<Product> & Pick<Product, 'stock' | 'minStock'>): Product {
  return {
    id: 'p',
    businessId: 'b',
    sku: 'SKU',
    name: 'Prod',
    unit: 'UND',
    status: 'ACTIVE',
    createdAt: '',
    updatedAt: '',
    ...partial,
  };
}

describe('inventory-stock', () => {
  it('clasifica disponible, bajo y agotado', () => {
    expect(productStockLevel(product({ stock: 10, minStock: 2 }))).toBe('available');
    expect(productStockLevel(product({ stock: 2, minStock: 2 }))).toBe('low');
    expect(productStockLevel(product({ stock: 1, minStock: 2 }))).toBe('low');
    expect(productStockLevel(product({ stock: 0, minStock: 2 }))).toBe('out');
  });

  it('cuenta indicadores reales', () => {
    const stats = countProductsByStockLevel([
      product({ stock: 10, minStock: 2 }),
      product({ stock: 1, minStock: 2 }),
      product({ stock: 0, minStock: 0 }),
    ]);
    expect(stats).toEqual({ total: 3, low: 1, out: 1 });
  });

  it('precio vacío es Sin definir', () => {
    expect(formatProductSalePrice(undefined)).toBe('Sin definir');
    expect(formatProductSalePrice(28000)).toContain('28');
  });
});
