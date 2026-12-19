/**
 * Pruebas del payload del diseño de tarjeta.
 *
 * Cubren el mapeo de colores al campo correcto del API (fallo histórico:
 * el color del sello iba en `labelColor`), el pendiente automático y que
 * solo espacios no cuenten como cambio.
 */
import { BusinessBranding, LoyaltyPassDesign } from '../../../data-access/models';
import {
  buildLoyaltyCardDesignPayload,
  derivePendingColor,
  hasLoyaltyCardDesignChanges,
  loyaltyCardDesignInitialValue,
  loyaltyDesignContrastIssues,
  normalizeStampIconValue,
} from './loyalty-card-design-payload';

const BRANDING: BusinessBranding = {
  displayName: 'Lubricantes KSC',
  primaryColor: '#0F1115',
  accentColor: '#F5CE68',
  logoUrl: null,
  symbolUrl: null,
  isDefault: false,
  updatedAt: null,
};

function design(overrides: Partial<LoyaltyPassDesign> = {}): LoyaltyPassDesign {
  return {
    id: 'd1',
    programId: 'p1',
    backgroundColor: '#0F5B5B',
    foregroundColor: '#FFFFFF',
    labelColor: '#FFFFFF',
    stampColor: null,
    stampPendingColor: null,
    stampIcon: 'circle',
    logoUrl: null,
    stripUrl: null,
    headerText: null,
    secondaryText: null,
    organizationName: null,
    rewardDescriptionTemplate: null,
    revision: 1,
    publishedRevision: null,
    publishedAt: null,
    hasUnpublishedChanges: true,
    updatedAt: '2026-12-19T10:00:00.000Z',
    ...overrides,
  };
}

describe('loyalty-card-design-payload', () => {
  it('sin diseño usa la marca del negocio, nunca la de la plataforma', () => {
    const value = loyaltyCardDesignInitialValue(null, BRANDING);
    expect(value.backgroundColor).toBe('#0F1115');
    expect(value.stampColor).toBe('#F5CE68');
  });

  it('sello vacío en el API toma el acento de la marca', () => {
    const value = loyaltyCardDesignInitialValue(design(), BRANDING);
    expect(value.stampColor).toBe('#F5CE68');
  });

  it('cada color va a su campo del contrato', () => {
    const payload = buildLoyaltyCardDesignPayload({
      ...loyaltyCardDesignInitialValue(design(), BRANDING),
      backgroundColor: '#112233',
      stampColor: '#aabbcc',
      foregroundColor: '#fefefe',
      stampPendingColor: '#445566',
    });
    expect(payload).toMatchObject({
      backgroundColor: '#112233',
      stampColor: '#AABBCC',
      foregroundColor: '#FEFEFE',
      labelColor: '#FEFEFE',
      stampPendingColor: '#445566',
    });
  });

  it('el pendiente igual al derivado del fondo se manda como null', () => {
    const value = loyaltyCardDesignInitialValue(design(), BRANDING);
    expect(value.stampPendingColor).toBe(derivePendingColor('#0F5B5B'));
    expect(buildLoyaltyCardDesignPayload(value).stampPendingColor).toBeNull();
  });

  it('textos vacíos o con espacios van como null y no cuentan como cambio', () => {
    const initial = loyaltyCardDesignInitialValue(design(), BRANDING);
    const current = { ...initial, headerText: '   ', secondaryText: ' ' };
    expect(buildLoyaltyCardDesignPayload(current).headerText).toBeNull();
    expect(hasLoyaltyCardDesignChanges(initial, current)).toBe(false);
    expect(hasLoyaltyCardDesignChanges(initial, { ...initial, headerText: 'Club' })).toBe(true);
  });

  it('iconos legados o desconocidos caen en círculo', () => {
    expect(normalizeStampIconValue('drop')).toBe('drop');
    expect(normalizeStampIconValue('check')).toBe('circle');
    expect(normalizeStampIconValue(undefined)).toBe('circle');
  });

  it('avisa poco contraste de texto y sello', () => {
    const base = loyaltyCardDesignInitialValue(design(), BRANDING);
    expect(loyaltyDesignContrastIssues(base)).toEqual([]);
    expect(
      loyaltyDesignContrastIssues({ ...base, foregroundColor: '#145F5F', stampColor: '#0F5C5C' }),
    ).toEqual(['text', 'stamp']);
  });
});
