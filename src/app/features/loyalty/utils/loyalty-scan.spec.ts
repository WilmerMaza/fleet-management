/**
 * Pruebas de la decisión tras escanear / escribir la cédula en cabina.
 */
import { LoyaltyCard, LoyaltyCardLookup } from '../../../data-access/models';
import {
  RECENT_VISIT_WINDOW_MS,
  decideScanAction,
  maskScanCode,
  normalizeScanCode,
  orderWalletProviders,
  scanIdempotencyKey,
} from './loyalty-scan';

const NOW = Date.parse('2026-12-21T15:00:00.000Z');

function card(overrides: Partial<LoyaltyCard> = {}): LoyaltyCard {
  return {
    id: 'card-1',
    businessId: 'b1',
    enrollmentId: 'e1',
    programId: 'p1',
    customerId: 'c1',
    status: 'ACTIVE',
    currentCycle: 1,
    visitsInCycle: 2,
    totalVisits: 2,
    visitsRequired: 5,
    visitsNeeded: 3,
    lastVisitAt: null,
    programName: 'Lavadas',
    programStatus: 'ACTIVE',
    repeatable: true,
    ...overrides,
  };
}

function lookup(cards: LoyaltyCard[], id = 'c1'): LoyaltyCardLookup {
  return {
    customer: {
      id,
      type: 'PERSON',
      displayName: 'Juan Pérez',
      documentType: 'CC',
      documentNumber: '1234567890',
      nit: null,
    },
    cards,
  };
}

describe('normalizeScanCode', () => {
  it('quita puntos, espacios y guiones y pasa a mayúsculas', () => {
    expect(normalizeScanCode(' 1.234.567-890 ')).toBe('1234567890');
    expect(normalizeScanCode('ab-12')).toBe('AB12');
    expect(normalizeScanCode(null)).toBe('');
  });
});

describe('maskScanCode', () => {
  it('deja visibles solo los últimos 4', () => {
    expect(maskScanCode('1234567890')).toBe('•••• 7890');
    expect(maskScanCode('123')).toBe('••••');
    expect(maskScanCode('')).toBe('');
  });
});

describe('decideScanAction', () => {
  it('sin resultados → not-found', () => {
    expect(decideScanAction([], { fromScan: true, now: NOW })).toEqual({ kind: 'not-found' });
  });

  it('escaneo con una sola tarjeta activa → auto', () => {
    const d = decideScanAction([lookup([card()])], { fromScan: true, now: NOW });
    expect(d.kind).toBe('auto');
  });

  it('escribir el documento nunca registra solo', () => {
    const d = decideScanAction([lookup([card()])], { fromScan: false, now: NOW });
    expect(d.kind).toBe('pick');
  });

  it('visita reciente → pide confirmación', () => {
    const recent = new Date(NOW - RECENT_VISIT_WINDOW_MS + 1000).toISOString();
    const d = decideScanAction([lookup([card({ lastVisitAt: recent })])], {
      fromScan: true,
      now: NOW,
    });
    expect(d.kind).toBe('confirm-recent');
  });

  it('visita antigua no bloquea el auto-registro', () => {
    const old = new Date(NOW - RECENT_VISIT_WINDOW_MS - 1000).toISOString();
    const d = decideScanAction([lookup([card({ lastVisitAt: old })])], {
      fromScan: true,
      now: NOW,
    });
    expect(d.kind).toBe('auto');
  });

  it('varias tarjetas activas → el operador elige', () => {
    const d = decideScanAction([lookup([card(), card({ id: 'card-2', programId: 'p2' })])], {
      fromScan: true,
      now: NOW,
    });
    expect(d).toMatchObject({ kind: 'pick', options: [{}, {}] });
  });

  it('ignora tarjetas de programas no activos', () => {
    const d = decideScanAction(
      [lookup([card(), card({ id: 'card-2', programStatus: 'PAUSED' })])],
      { fromScan: true, now: NOW },
    );
    expect(d).toMatchObject({ kind: 'auto', option: { card: { id: 'card-1' } } });
  });

  it('cliente sin tarjetas usables → no-cards', () => {
    const d = decideScanAction([lookup([card({ programStatus: 'PAUSED' })])], {
      fromScan: true,
      now: NOW,
    });
    expect(d).toMatchObject({ kind: 'no-cards', customers: [{ id: 'c1' }] });
  });

  it('documento repetido en dos clientes → elegir, nunca auto', () => {
    const d = decideScanAction(
      [lookup([card()], 'c1'), lookup([card({ id: 'card-9', customerId: 'c2' })], 'c2')],
      { fromScan: true, now: NOW },
    );
    expect(d.kind).toBe('pick');
  });
});

describe('scanIdempotencyKey', () => {
  it('distingue origen y no se repite', () => {
    const a = scanIdempotencyKey('card-1', true);
    const b = scanIdempotencyKey('card-1', true);
    expect(a.startsWith('scan-card-1-')).toBe(true);
    expect(scanIdempotencyKey('card-1', false).startsWith('desk-card-1-')).toBe(true);
    expect(a).not.toBe(b);
    expect(a.length).toBeLessThanOrEqual(120);
  });
});

describe('orderWalletProviders', () => {
  it('con iPhone prefiere Apple y deja Google de respaldo', () => {
    expect(orderWalletProviders({ apple: true, google: true }, true)).toEqual(['APPLE', 'GOOGLE']);
  });

  it('sin preferencia iOS prefiere Google (Android frecuente en taller)', () => {
    expect(orderWalletProviders({ apple: true, google: true }, false)).toEqual(['GOOGLE', 'APPLE']);
  });

  it('solo devuelve los proveedores configurados', () => {
    expect(orderWalletProviders({ apple: true, google: false }, true)).toEqual(['APPLE']);
    expect(orderWalletProviders({ apple: false, google: true }, true)).toEqual(['GOOGLE']);
    expect(orderWalletProviders({ apple: false, google: false }, false)).toEqual([]);
  });
});
