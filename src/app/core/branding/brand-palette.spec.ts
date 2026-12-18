/**
 * Normalización, contraste y derivación de la paleta de marca blanca.
 */
import {
  brandContrastIssues,
  contrastRatio,
  deriveBrandPalette,
  isKontiBrand,
  KONTI_BRAND_COLORS,
  normalizeHexColor,
} from './brand-palette';

describe('normalizeHexColor', () => {
  it('acepta forma corta, sin # y minúsculas', () => {
    expect(normalizeHexColor('#abc')).toBe('#AABBCC');
    expect(normalizeHexColor('0f5b5b')).toBe('#0F5B5B');
    expect(normalizeHexColor('  #19c3b1 ')).toBe('#19C3B1');
  });

  it('rechaza valores inválidos', () => {
    expect(normalizeHexColor('')).toBeNull();
    expect(normalizeHexColor(null)).toBeNull();
    expect(normalizeHexColor('#12345')).toBeNull();
    expect(normalizeHexColor('red')).toBeNull();
  });
});

describe('contrastRatio', () => {
  it('blanco/negro = 21 y es simétrico', () => {
    expect(contrastRatio('#FFFFFF', '#000000')).toBeCloseTo(21, 1);
    expect(contrastRatio('#000000', '#FFFFFF')).toBeCloseTo(21, 1);
  });
});

describe('brandContrastIssues', () => {
  it('KONTI cumple AA', () => {
    expect(brandContrastIssues(KONTI_BRAND_COLORS)).toEqual([]);
  });

  it('detecta primario claro y acento oscuro', () => {
    expect(brandContrastIssues({ primaryColor: '#FFE066', accentColor: '#1E293B' })).toEqual([
      'PRIMARY_LOW_CONTRAST',
      'ACCENT_LOW_CONTRAST',
    ]);
  });
});

describe('deriveBrandPalette', () => {
  const palette = deriveBrandPalette({ primaryColor: '#1d4ed8', accentColor: '#f59e0b' });

  it('conserva los colores base normalizados', () => {
    expect(palette.primary).toBe('#1D4ED8');
    expect(palette.accent).toBe('#F59E0B');
  });

  it('pressed es más oscuro y bright/soft más claros que el primario', () => {
    const lum = (hex: string) => contrastRatio(hex, '#000000');
    expect(lum(palette['primary-pressed'])).toBeLessThan(lum(palette.primary));
    expect(lum(palette['primary-bright'])).toBeGreaterThan(lum(palette.primary));
    expect(lum(palette['primary-soft'])).toBeGreaterThan(lum(palette['primary-bright']));
    expect(lum(palette['accent-pressed'])).toBeLessThan(lum(palette.accent));
  });

  it('las transparencias usan el color base', () => {
    expect(palette['primary-overlay']).toBe('rgba(29, 78, 216, 0.1)');
    expect(palette['accent-soft']).toBe('rgba(245, 158, 11, 0.14)');
    expect(palette['nav-hover']).toBe('rgba(245, 158, 11, 0.12)');
  });
});

describe('isKontiBrand', () => {
  it('reconoce la marca por defecto sin importar el formato', () => {
    expect(isKontiBrand({ primaryColor: '#0f5b5b', accentColor: '19c3b1' })).toBe(true);
    expect(isKontiBrand({ primaryColor: '#1D4ED8', accentColor: '#19C3B1' })).toBe(false);
  });
});
