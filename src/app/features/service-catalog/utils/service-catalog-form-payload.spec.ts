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

  it('conserva códigos numéricos y sube categoría', () => {
    const payload = buildServiceCatalogFieldsPayload({
      code: ' 01 ',
      name: 'soat',
      category: '  documentos ',
      description: '  Renovación anual  ',
      status: 'ACTIVE',
    });

    expect(payload.code).toBe('01');
    expect(payload.name).toBe('SOAT');
    expect(payload.category).toBe('DOCUMENTOS');
    expect(payload.description).toBe('Renovación anual');
  });
});

describe('buildServiceCatalogUpdatePayload', () => {
  it('no incluye code y normaliza el resto', () => {
    const payload = buildServiceCatalogUpdatePayload({
      code: 'NO_DEBE_SALIR',
      name: '  Nombre  ',
      category: '',
      description: '  nota  ',
      status: 'INACTIVE',
    });

    expect(payload).toEqual({
      name: 'NOMBRE',
      category: undefined,
      description: 'nota',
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
    });
    const dirtySpaces = {
      ...opened,
      code: '  ACEITE  ',
      name: '  Cambio  ',
      category: '  Mant  ',
    };
    expect(hasServiceCatalogFormChanges(dirtySpaces, opened)).toBe(false);
  });

  it('detecta cambio real de nombre', () => {
    const opened = serviceCatalogFormInitialValue({ code: 'A', name: 'Uno' });
    const current = { ...opened, name: 'Dos' };
    expect(hasServiceCatalogFormChanges(current, opened)).toBe(true);
  });
});
