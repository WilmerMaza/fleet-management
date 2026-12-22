/**
 * Unit: normalización del payload de alta de empresa.
 */
import { describe, expect, it } from 'vitest';
import {
  buildPlatformBusinessFieldsPayload,
  hasPlatformBusinessFormChanges,
  PLATFORM_BUSINESS_FORM_EMPTY,
} from './platform-business-form-payload';

describe('buildPlatformBusinessFieldsPayload', () => {
  it('exige nombre y adminEmail normalizados; omite opcionales vacíos', () => {
    const payload = buildPlatformBusinessFieldsPayload({
      name: '  Taller Norte  ',
      legalName: '  ',
      taxId: ' 900 123  ',
      email: '  Contacto@Taller.LOCAL ',
      phone: '+57 300 123 4567',
      address: '',
      planCode: '',
      adminEmail: ' Admin@Taller.LOCAL ',
    });

    expect(payload).toEqual({
      name: 'Taller Norte',
      legalName: undefined,
      taxId: '900123',
      email: 'contacto@taller.local',
      phone: '+573001234567',
      address: undefined,
      planCode: undefined,
      adminEmail: 'admin@taller.local',
    });
  });

  it('normaliza el código de plan a mayúsculas', () => {
    const payload = buildPlatformBusinessFieldsPayload({
      ...PLATFORM_BUSINESS_FORM_EMPTY,
      name: 'Taller Norte',
      planCode: ' pro ',
      adminEmail: 'admin@taller.local',
    });

    expect(payload.planCode).toBe('PRO');
  });
});

describe('hasPlatformBusinessFormChanges', () => {
  it('ignora solo espacios respecto al vacío inicial', () => {
    expect(
      hasPlatformBusinessFormChanges(PLATFORM_BUSINESS_FORM_EMPTY, {
        ...PLATFORM_BUSINESS_FORM_EMPTY,
        name: '   ',
      }),
    ).toBe(false);
  });

  it('detecta un valor real escrito', () => {
    expect(
      hasPlatformBusinessFormChanges(PLATFORM_BUSINESS_FORM_EMPTY, {
        ...PLATFORM_BUSINESS_FORM_EMPTY,
        name: 'Taller Norte',
      }),
    ).toBe(true);
  });
});
