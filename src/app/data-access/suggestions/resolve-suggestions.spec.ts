/**
 * Resolución de sugerencias: generales, reglas del vehículo, inactivos y empates.
 */
import { Product } from '../models/inventory.model';
import {
  ServiceProductSuggestion,
  ServiceProductVehicleRule,
  VehicleMatchProfile,
} from '../models/service-suggestion.model';
import { resolveServiceSuggestions } from './resolve-suggestions';

const stamp = '2026-01-01T00:00:00.000Z';

function product(partial: Partial<Product> & Pick<Product, 'id' | 'name'>): Product {
  return {
    businessId: 'biz',
    sku: partial.id,
    unit: 'L',
    stock: 10,
    minStock: 1,
    price: 28000,
    status: 'ACTIVE',
    createdAt: stamp,
    updatedAt: stamp,
    ...partial,
  };
}

function suggestion(
  partial: Partial<ServiceProductSuggestion> & Pick<ServiceProductSuggestion, 'id' | 'productId'>,
): ServiceProductSuggestion {
  return {
    businessId: 'biz',
    serviceTypeId: 'st-oil',
    defaultQuantity: 4,
    unit: 'L',
    status: 'ACTIVE',
    createdAt: stamp,
    updatedAt: stamp,
    ...partial,
  };
}

function rule(
  partial: Partial<ServiceProductVehicleRule> & Pick<ServiceProductVehicleRule, 'id'>,
): ServiceProductVehicleRule {
  return {
    businessId: 'biz',
    suggestionId: 'sug-1',
    serviceTypeId: 'st-oil',
    effect: 'ADJUST_QUANTITY',
    quantity: 5,
    status: 'ACTIVE',
    createdAt: stamp,
    updatedAt: stamp,
    ...partial,
  };
}

const corolla: VehicleMatchProfile = {
  brand: 'Toyota',
  line: 'Corolla',
  year: 2020,
  engineCapacity: '1.8',
};

describe('resolveServiceSuggestions', () => {
  const oil = product({ id: 'prod-oil', name: 'Aceite 5W30', sku: 'OIL-5W30', price: 28000 });
  const synthetic = product({
    id: 'prod-syn',
    name: 'Aceite 0W20',
    sku: 'OIL-0W20',
    price: 36000,
    unit: 'L',
  });
  const inactive = product({
    id: 'prod-old',
    name: 'Aceite vencido',
    status: 'INACTIVE',
    price: 1000,
  });

  it('un servicio sin sugerencias no devuelve líneas', () => {
    expect(resolveServiceSuggestions([], [], [oil], corolla)).toEqual([]);
  });

  it('sin regla vehicular usa la sugerencia general', () => {
    const lines = resolveServiceSuggestions(
      [suggestion({ id: 'sug-1', productId: 'prod-oil' })],
      [],
      [oil],
      {
        brand: 'Chevrolet',
        line: 'NPR',
      },
    );
    expect(lines).toHaveLength(1);
    expect(lines[0]).toMatchObject({
      productId: 'prod-oil',
      quantity: 4,
      source: 'GENERAL',
      unitPrice: 28000,
      stock: 10,
    });
  });

  it('una regla más específica pisa la cantidad general y la de solo marca', () => {
    const lines = resolveServiceSuggestions(
      [suggestion({ id: 'sug-1', productId: 'prod-oil' })],
      [
        rule({
          id: 'rule-brand',
          brand: 'Toyota',
          quantity: 6,
          updatedAt: '2026-02-01T00:00:00.000Z',
        }),
        rule({
          id: 'rule-full',
          brand: 'Toyota',
          line: 'Corolla',
          year: 2020,
          engineCapacity: '1.8',
          quantity: 5,
          updatedAt: '2026-03-01T00:00:00.000Z',
        }),
      ],
      [oil],
      corolla,
    );
    expect(lines[0]).toMatchObject({ quantity: 5, source: 'VEHICLE', ruleId: 'rule-full' });
  });

  it('sustituye el producto cuando la regla compatible lo pide', () => {
    const lines = resolveServiceSuggestions(
      [suggestion({ id: 'sug-1', productId: 'prod-oil' })],
      [
        rule({
          id: 'rule-sub',
          brand: 'Chevrolet',
          line: 'N300',
          effect: 'SUBSTITUTE',
          substituteProductId: 'prod-syn',
          quantity: 3,
        }),
      ],
      [oil, synthetic],
      { brand: 'chevrolet', line: 'n300' },
    );
    expect(lines[0]).toMatchObject({
      productId: 'prod-syn',
      productName: 'Aceite 0W20',
      quantity: 3,
      unitPrice: 36000,
      source: 'VEHICLE',
    });
  });

  it('una regla con versión no aplica si el vehículo no tiene versión', () => {
    const lines = resolveServiceSuggestions(
      [suggestion({ id: 'sug-1', productId: 'prod-oil' })],
      [
        rule({
          id: 'rule-version',
          brand: 'Toyota',
          line: 'Corolla',
          version: 'XLE',
          quantity: 9,
        }),
      ],
      [oil],
      corolla,
    );
    expect(lines[0]).toMatchObject({ quantity: 4, source: 'GENERAL', ruleId: undefined });
  });

  it('no recomienda un producto inactivo ni un sustituto inactivo', () => {
    const lines = resolveServiceSuggestions(
      [
        suggestion({ id: 'sug-dead', productId: 'prod-old' }),
        suggestion({ id: 'sug-1', productId: 'prod-oil', serviceTypeId: 'st-oil' }),
      ],
      [
        rule({
          id: 'rule-bad-sub',
          suggestionId: 'sug-1',
          brand: 'Toyota',
          effect: 'SUBSTITUTE',
          substituteProductId: 'prod-old',
          quantity: 2,
        }),
      ],
      [oil, inactive],
      corolla,
    );
    expect(lines.map((line) => line.productId)).toEqual(['prod-oil']);
    expect(lines[0].source).toBe('GENERAL');
  });

  it('dos servicios pueden recomendar el mismo producto con cantidades distintas', () => {
    const filter = product({ id: 'prod-filter', name: 'Filtro', unit: 'UND', price: 45000 });
    const lines = [
      ...resolveServiceSuggestions(
        [
          suggestion({
            id: 'sug-a',
            serviceTypeId: 'st-filter',
            productId: 'prod-filter',
            defaultQuantity: 1,
            unit: 'UND',
          }),
        ],
        [],
        [filter],
        corolla,
      ),
      ...resolveServiceSuggestions(
        [
          suggestion({
            id: 'sug-b',
            serviceTypeId: 'st-brakes',
            productId: 'prod-filter',
            defaultQuantity: 2,
            unit: 'UND',
          }),
        ],
        [],
        [filter],
        corolla,
      ),
    ];
    expect(lines.map((line) => line.quantity)).toEqual([1, 2]);
    expect(new Set(lines.map((line) => line.productId)).size).toBe(1);
  });

  it('no altera los objetos de entrada', () => {
    const items = [suggestion({ id: 'sug-1', productId: 'prod-oil' })];
    const before = items[0].defaultQuantity;
    resolveServiceSuggestions(items, [], [oil], null);
    expect(items[0].defaultQuantity).toBe(before);
    expect(oil.stock).toBe(10);
    expect(oil.price).toBe(28000);
  });
});
