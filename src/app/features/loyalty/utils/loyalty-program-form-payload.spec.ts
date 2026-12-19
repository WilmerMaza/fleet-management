/**
 * Pruebas del payload de reglas y recompensa: normalización y PATCH por
 * pestaña (guardar la recompensa no reenvía las visitas).
 */
import {
  buildLoyaltyProgramFieldsPayload,
  buildLoyaltyRewardPayload,
  buildLoyaltyRulesPayload,
  hasLoyaltyRulesChanges,
  loyaltyProgramFormInitialValue,
} from './loyalty-program-form-payload';

describe('loyalty-program-form-payload', () => {
  const base = {
    ...loyaltyProgramFormInitialValue(),
    name: '  Cambio   de aceite ',
    description: '   ',
    visitsRequired: 5,
    rewardTitle: ' Cambio gratis ',
    rewardDescription: '',
  };

  it('alta: limpia espacios y omite opcionales vacíos', () => {
    expect(buildLoyaltyProgramFieldsPayload(base)).toEqual({
      name: 'Cambio de aceite',
      description: undefined,
      visitsRequired: 5,
      repeatable: true,
      rewardTitle: 'Cambio gratis',
      rewardDescription: undefined,
    });
  });

  it('reglas y recompensa solo llevan sus campos', () => {
    expect(Object.keys(buildLoyaltyRulesPayload(base)).sort()).toEqual([
      'description',
      'name',
      'repeatable',
      'visitsRequired',
    ]);
    expect(Object.keys(buildLoyaltyRewardPayload(base)).sort()).toEqual([
      'rewardDescription',
      'rewardTitle',
    ]);
    expect(buildLoyaltyRulesPayload(base).description).toBeNull();
  });

  it('solo espacios no es un cambio', () => {
    expect(hasLoyaltyRulesChanges(base, { ...base, name: 'Cambio de aceite' })).toBe(false);
    expect(hasLoyaltyRulesChanges(base, { ...base, visitsRequired: 6 })).toBe(true);
  });
});
