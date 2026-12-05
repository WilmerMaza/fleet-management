/**
 * Normalización del formulario de producto (precio comercial opcional + clasificación).
 */
import { describe, expect, it } from 'vitest';
import {
  buildProductCreatePayload,
  buildProductFieldsPayload,
  buildProductUpdatePayload,
  hasProductFormChanges,
  productFormInitialValue,
  ProductFormValue,
  resolveLeafCategoryId,
} from './product-form-payload';

const base: ProductFormValue = {
  sku: ' oil-5w30 ',
  name: '  Aceite 5W30  ',
  description: '  Multigrado  ',
  unit: 'Litro (L)',
  stock: 10.9,
  minStock: -2,
  price: 28000.456,
  rootCategoryId: 'pcat-lubricantes',
  subcategoryId: 'pcat-aceites-motor',
  brandId: 'pbrand-mobil',
};

describe('product-form-payload', () => {
  it('normaliza identificación, existencias, precio y hoja de categoría', () => {
    const fields = buildProductFieldsPayload(base);
    expect(fields.sku).toBe('OIL-5W30');
    expect(fields.name).toBe('ACEITE 5W30');
    expect(fields.description).toBe('Multigrado');
    expect(fields.unit).toBe('L');
    expect(fields.stock).toBe(10);
    expect(fields.minStock).toBe(0);
    expect(fields.price).toBe(28000.46);
    expect(fields.categoryId).toBe('pcat-aceites-motor');
    expect(fields.brandId).toBe('pbrand-mobil');
  });

  it('usa la categoría raíz cuando no hay subcategoría', () => {
    expect(resolveLeafCategoryId('root-1', null)).toBe('root-1');
    expect(resolveLeafCategoryId('root-1', 'sub-1')).toBe('sub-1');
    expect(resolveLeafCategoryId(null, null)).toBeNull();
  });

  it('omite precio vacío y no lo confunde con stock', () => {
    const fields = buildProductFieldsPayload({ ...base, price: null, stock: 5 });
    expect(fields.price).toBeUndefined();
    expect(fields.stock).toBe(5);
  });

  it('rechaza precio negativo en normalización (queda omitido)', () => {
    const fields = buildProductFieldsPayload({ ...base, price: -1 });
    expect(fields.price).toBeUndefined();
  });

  it('create incluye status ACTIVE y el precio', () => {
    const created = buildProductCreatePayload(buildProductFieldsPayload(base));
    expect(created.status).toBe('ACTIVE');
    expect(created.price).toBe(28000.46);
    expect(created.categoryId).toBe('pcat-aceites-motor');
  });

  it('update envía price null para limpiar salePrice y conserva clasificación', () => {
    const patch = buildProductUpdatePayload(buildProductFieldsPayload({ ...base, price: null }));
    expect(patch.price).toBeNull();
    expect(patch.minStock).toBe(0);
    expect(patch.categoryId).toBe('pcat-aceites-motor');
    expect(patch).not.toHaveProperty('stock');
  });

  it('detecta cambio de precio y clasificación', () => {
    const withoutPrice = productFormInitialValue({
      id: 'p1',
      businessId: 'b1',
      sku: 'X',
      name: 'Y',
      unit: 'UND',
      stock: 0,
      minStock: 0,
      status: 'ACTIVE',
      createdAt: '',
      updatedAt: '',
    });
    const withPrice = { ...withoutPrice, price: 1000 };
    expect(hasProductFormChanges(withoutPrice, withPrice)).toBe(true);
    expect(hasProductFormChanges(withoutPrice, withoutPrice)).toBe(false);
    const withCat = { ...withoutPrice, rootCategoryId: 'c1' };
    expect(hasProductFormChanges(withoutPrice, withCat)).toBe(true);
  });
});
