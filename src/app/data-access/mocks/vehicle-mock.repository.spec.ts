/**
 * Listado de vehículos: filtro por flota para la tabla de asignados.
 */
import { firstValueFrom } from 'rxjs';
import { mockDb } from './mock-db';
import { VehicleMockRepository } from './vehicle-mock.repository';

describe('VehicleMockRepository.list', () => {
  const repo = new VehicleMockRepository();
  const businessId = mockDb.business.id;

  it('filtra por fleetId sin devolver el parque completo', async () => {
    const page = await firstValueFrom(
      repo.list(businessId, { fleetId: 'fleet-001', pageSize: 25 }),
    );
    expect(page.items.length).toBeGreaterThan(1);
    expect(page.items.every((v) => v.fleetId === 'fleet-001')).toBe(true);
    expect(page.total).toBe(page.items.length);
  });
});
