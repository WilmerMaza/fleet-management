import { describe, expect, it } from 'vitest';
import {
  buildProductBrandFieldsPayload,
  buildProductCategoryFieldsPayload,
} from './product-catalog-form-payload';

describe('product-catalog-form-payload', () => {
  it('categoría: nombre en mayúsculas, código sin espacios, opcionales vacíos → undefined', () => {
    expect(
      buildProductCategoryFieldsPayload({
        name: '  aceite   sintético  ',
        code: ' ace 01 ',
        description: '  Lubricante  premium  ',
      }),
    ).toEqual({
      name: 'ACEITE SINTÉTICO',
      code: 'ACE01',
      description: 'Lubricante premium',
    });

    expect(
      buildProductCategoryFieldsPayload({
        name: 'Filtros',
        code: '   ',
        description: '',
      }),
    ).toEqual({
      name: 'FILTROS',
      code: undefined,
      description: undefined,
    });
  });

  it('marca: nombre en mayúsculas y descripción opcional limpia', () => {
    expect(
      buildProductBrandFieldsPayload({
        name: '  mobil   1  ',
        description: '  Línea  premium  ',
      }),
    ).toEqual({
      name: 'MOBIL 1',
      description: 'Línea premium',
    });

    expect(buildProductBrandFieldsPayload({ name: 'Castrol', description: '  ' })).toEqual({
      name: 'CASTROL',
      description: undefined,
    });
  });
});
