/**
 * El mock pagina, busca y ordena el conjunto completo, no la página actual.
 */
import { firstValueFrom } from 'rxjs';
import { FleetMockRepository } from './fleet-mock.repository';
import { mockDb } from './mock-db';

describe('FleetMockRepository.list', () => {
  const repo = new FleetMockRepository();
  const businessId = mockDb.business.id;

  it('devuelve 25 ítems por defecto y el total del conjunto', async () => {
    const page = await firstValueFrom(repo.list(businessId));
    expect(page.pageSize).toBe(25);
    expect(page.items.length).toBe(25);
    expect(page.total).toBe(mockDb.fleets.length);
    expect(page.items[0].customerName).toBeTruthy();
    expect(page.items[0].vehicleCount).toBeGreaterThanOrEqual(0);
  });

  it('busca por cliente en todo el conjunto y luego recorta', async () => {
    const page = await firstValueFrom(
      repo.list(businessId, { search: 'Magdalena', page: 1, pageSize: 10 }),
    );
    expect(page.items.length).toBeLessThanOrEqual(10);
    expect(page.total).toBeGreaterThan(page.items.length);
    expect(page.items.every((f) => f.customerName?.includes('Magdalena'))).toBe(true);
  });

  it('el resumen cuenta vehículos, no programaciones sueltas', async () => {
    const summary = await firstValueFrom(repo.getSummary(businessId, 'fleet-001'));
    expect(summary.vehicleCount).toBe(3);
    expect(summary.onTrack + summary.upcoming + summary.overdue).toBe(summary.vehicleCount);
    expect(summary.vehicles.every((v) => v.status)).toBe(true);
  });

  it('asignar cierra la pertenencia previa del vehículo', async () => {
    const vehicleId = 'veh-005';
    await firstValueFrom(repo.assignVehicle(businessId, 'fleet-001', vehicleId));
    const assigned = mockDb.vehicles.find((v) => v.id === vehicleId);
    expect(assigned?.fleetId).toBe('fleet-001');
    const open = mockDb.fleetVehicles.filter(
      (fv) => fv.vehicleId === vehicleId && !fv.unassignedAt,
    );
    expect(open).toHaveLength(1);
    expect(open[0].fleetId).toBe('fleet-001');
    await firstValueFrom(repo.unassignVehicle(businessId, 'fleet-001', vehicleId));
  });

  it('ordena por vehículos descendente antes de paginar', async () => {
    const page = await firstValueFrom(
      repo.list(businessId, { sortBy: 'vehicleCount', sortDir: 'desc', pageSize: 10 }),
    );
    const counts = page.items.map((f) => f.vehicleCount ?? 0);
    expect([...counts].sort((a, b) => b - a)).toEqual(counts);
  });
});
