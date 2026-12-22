/**
 * Pruebas del preview de entidad en el estado de navegación (KMDS-006).
 */
import { describe, expect, it } from 'vitest';
import {
  entityPreviewState,
  entityTransitionName,
  readEntityPreview,
} from './fleet-entity-preview';

describe('fleet-entity-preview', () => {
  it('genera la clave por entidad y el nombre de transición', () => {
    expect(entityPreviewState('customer', 'c-1', 'Ana Gómez')).toEqual({
      customerPreview: { id: 'c-1', title: 'Ana Gómez' },
    });
    expect(entityTransitionName('loyaltyProgram', 'p-1')).toBe('loyaltyProgram-p-1');
  });

  it('lee el preview solo para la misma entidad e id', () => {
    const state = entityPreviewState('fleet', 'f-1', 'Flota Norte');
    expect(readEntityPreview(state, 'fleet', 'f-1')).toEqual({ id: 'f-1', title: 'Flota Norte' });
    expect(readEntityPreview(state, 'fleet', 'f-2')).toBeNull();
    expect(readEntityPreview(state, 'customer', 'f-1')).toBeNull();
  });

  it('ignora estados vacíos o malformados', () => {
    expect(readEntityPreview(null, 'sale', 's-1')).toBeNull();
    expect(readEntityPreview({ salePreview: { id: 's-1', title: '' } }, 'sale', 's-1')).toBeNull();
    expect(readEntityPreview({ salePreview: 'x' }, 'sale', 's-1')).toBeNull();
    expect(readEntityPreview({}, 'sale', null)).toBeNull();
  });
});
