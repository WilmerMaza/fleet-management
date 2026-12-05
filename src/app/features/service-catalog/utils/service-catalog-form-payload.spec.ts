/**
 * Normalización del payload de catálogo (formularios-fleet).
 */
import { describe, expect, it } from 'vitest';
import {
  buildServiceCatalogFieldsPayload,
  buildServiceCatalogUpdatePayload,
  hasServiceCatalogFormChanges,
  serviceCatalogFormInitialValue,
} from './service-catalog-form-payload';

describe('buildServiceCatalogFieldsPayload', () => {
  it('código sin espacios; nombre/categoría en mayúsculas con espacios', () => {
    const payload = buildServiceCatalogFieldsPayload({
      code: '  cambio  aceite  ',
      name: '  CAMBIO DE FILTRO Motor ',
      category: '   ',
      description: '',
      price: null,
      status: 'ACTIVE',
    });

    expect(payload).toEqual({
      code: 'CAMBIOACEITE',
      name: 'CAMBIO DE FILTRO MOTOR',
      category: undefined,
      description: undefined,
      status: 'ACTIVE',
    });
  });

  it('conserva códigos numéricos, sube categoría e incluye precio', () => {
    const payload = buildServiceCatalogFieldsPayload({
      code: ' 01 ',
      name: 'soat',
      category: '  documentos ',
      description: '  Renovación anual  ',
      price: 30000.456,
      status: 'ACTIVE',
    });

    expect(payload.code).toBe('01');
    expect(payload.name).toBe('SOAT');
    expect(payload.category).toBe('DOCUMENTOS');
    expect(payload.description).toBe('Renovación anual');
    expect(payload.price).toBe(30000.46);
  });
});

describe('buildServiceCatalogUpdatePayload', () => {
  it('no incluye code, normaliza el resto y limpia precio vacío', () => {
    const payload = buildServiceCatalogUpdatePayload({
      code: 'NO_DEBE_SALIR',
      name: '  Nombre  ',
      category: '',
      description: '  nota  ',
      price: null,
      status: 'INACTIVE',
    });

    expect(payload).toEqual({
      name: 'NOMBRE',
      category: undefined,
      description: 'nota',
      price: null,
      status: 'INACTIVE',
    });
    expect(payload).not.toHaveProperty('code');
  });
});

describe('hasServiceCatalogFormChanges', () => {
  it('ignora solo espacios equivalentes tras normalizar', () => {
    const opened = serviceCatalogFormInitialValue({
      code: 'ACEITE',
      name: 'Cambio',
      category: 'Mant',
      price: 10000,
    });
    const dirtySpaces = {
      ...opened,
      code: '  ACEITE  ',
      name: '  Cambio  ',
      category: '  Mant  ',
    };
    expect(hasServiceCatalogFormChanges(dirtySpaces, opened)).toBe(false);
  });

  it('detecta cambio real de nombre o precio', () => {
    const opened = serviceCatalogFormInitialValue({ code: 'A', name: 'Uno', price: 1000 });
    expect(hasServiceCatalogFormChanges({ ...opened, name: 'Dos' }, opened)).toBe(true);
    expect(hasServiceCatalogFormChanges({ ...opened, price: 2000 }, opened)).toBe(true);
  });
});
