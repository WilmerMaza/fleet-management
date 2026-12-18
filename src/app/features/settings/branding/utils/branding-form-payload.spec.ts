/**
 * Pruebas del payload de marca: normalización, cambios y contraste.
 */
import { describe, expect, it } from 'vitest';
import {
  brandAssetFileError,
  brandingFormContrastIssues,
  brandingFormInitialValue,
  buildBrandingFieldsPayload,
  hasBrandingFormChanges,
} from './branding-form-payload';

describe('branding-form-payload', () => {
  it('sin marca propone los colores KONTI', () => {
    expect(brandingFormInitialValue(null)).toEqual({
      displayName: '',
      primaryColor: '#0F5B5B',
      accentColor: '#19C3B1',
      sidebarColor: '#0F172A',
    });
  });

  it('normaliza nombre y colores', () => {
    expect(
      buildBrandingFieldsPayload({
        displayName: '  Lubricantes   del Norte ',
        primaryColor: '1e3a8a',
        accentColor: '#fb5',
        sidebarColor: '111827',
      }),
    ).toEqual({
      displayName: 'Lubricantes del Norte',
      primaryColor: '#1E3A8A',
      accentColor: '#FFBB55',
      sidebarColor: '#111827',
    });
  });

  it('nombre vacío → undefined', () => {
    const payload = buildBrandingFieldsPayload({
      displayName: '   ',
      primaryColor: '#0F5B5B',
      accentColor: '#19C3B1',
      sidebarColor: '#0F172A',
    });
    expect(payload.displayName).toBeUndefined();
  });

  it('solo espacios o mayúsculas no cuentan como cambio', () => {
    const initial = brandingFormInitialValue(null);
    expect(
      hasBrandingFormChanges(initial, {
        displayName: '  ',
        primaryColor: '#0f5b5b',
        accentColor: '19c3b1',
        sidebarColor: '0f172a',
      }),
    ).toBe(false);
    expect(hasBrandingFormChanges(initial, { ...initial, sidebarColor: '#111827' })).toBe(true);
  });

  it('detecta contraste insuficiente solo con hex válidos', () => {
    expect(
      brandingFormContrastIssues({
        displayName: '',
        primaryColor: '#FFE600',
        accentColor: '#19C3B1',
        sidebarColor: '#0F172A',
      }),
    ).toEqual(['PRIMARY_LOW_CONTRAST']);
    expect(
      brandingFormContrastIssues({
        displayName: '',
        primaryColor: '#0F5B5B',
        accentColor: '#19C3B1',
        sidebarColor: '#F8FAFC',
      }),
    ).toEqual(['SIDEBAR_LOW_CONTRAST']);
    expect(
      brandingFormContrastIssues({
        displayName: '',
        primaryColor: '#FFE',
        accentColor: '#zz',
        sidebarColor: '#0F172A',
      }),
    ).toEqual([]);
  });

  it('valida tipo y tamaño del archivo de marca', () => {
    expect(brandAssetFileError({ type: 'image/svg+xml', size: 2_000 })).toBeNull();
    expect(brandAssetFileError({ type: 'image/gif', size: 2_000 })).toMatch(/Formato/);
    expect(brandAssetFileError({ type: 'image/png', size: 600 * 1024 })).toMatch(/512 KB/);
  });
});
