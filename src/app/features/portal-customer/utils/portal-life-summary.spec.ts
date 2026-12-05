/**
 * Derivados de resumen del portal.
 */
import { describe, expect, it } from 'vitest';
import {
  lastCompletedService,
  nextMaintenanceHint,
  openMaintenanceRows,
} from './portal-life-summary';

describe('portal-life-summary', () => {
  it('filtra mantenimientos abiertos', () => {
    const open = openMaintenanceRows([
      {
        id: '1',
        serviceTypeCode: 'A',
        serviceTypeName: 'Aceite',
        status: 'SCHEDULED',
        nextDueMileage: 1,
        nextDueDate: null,
        everyKm: null,
        everyMonths: null,
      },
      {
        id: '2',
        serviceTypeCode: 'B',
        serviceTypeName: 'Frenos',
        status: 'DONE',
        nextDueMileage: null,
        nextDueDate: null,
        everyKm: null,
        everyMonths: null,
      },
    ]);
    expect(open).toHaveLength(1);
    expect(open[0]!.id).toBe('1');
  });

  it('prioriza próximo por km', () => {
    const hint = nextMaintenanceHint([
      {
        id: '1',
        serviceTypeCode: 'A',
        serviceTypeName: 'Aceite',
        status: 'SCHEDULED',
        nextDueMileage: 92000,
        nextDueDate: null,
        everyKm: 10000,
        everyMonths: null,
      },
    ]);
    expect(hint).toContain('92');
  });

  it('último servicio es el primero de la lista', () => {
    expect(
      lastCompletedService([
        {
          id: 'a',
          orderNumber: 'OT-1',
          closedAt: '2026-01-01T00:00:00.000Z',
          mileage: 1,
          status: 'COMPLETED',
          businessName: 'X',
          primaryServiceName: 'Aceite',
          items: [],
        },
      ])?.id,
    ).toBe('a');
    expect(lastCompletedService([])).toBeNull();
  });
});
