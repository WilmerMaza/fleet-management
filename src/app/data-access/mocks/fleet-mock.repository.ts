import { Injectable } from '@angular/core';
import { delay, Observable, of, throwError } from 'rxjs';
import { FleetRepository } from '../repositories/fleet.repository';
import { Fleet, FleetSummary, ListQuery, Paginated } from '../models';
import { mockDb } from './mock-db';

@Injectable()
export class FleetMockRepository extends FleetRepository {
  list(businessId: string, query: ListQuery = {}): Observable<Paginated<Fleet>> {
    let items = mockDb.fleets.filter((f) => f.businessId === businessId);
    if (query.search) {
      const q = query.search.toLowerCase();
      items = items.filter((f) => f.name.toLowerCase().includes(q));
    }
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 20;
    const start = (page - 1) * pageSize;
    return of({
      items: items.slice(start, start + pageSize),
      total: items.length,
      page,
      pageSize,
    }).pipe(delay(150));
  }

  getById(businessId: string, id: string): Observable<Fleet> {
    const item = mockDb.fleets.find((f) => f.businessId === businessId && f.id === id);
    return item ? of(item).pipe(delay(100)) : throwError(() => new Error('Flota no encontrada'));
  }

  create(
    businessId: string,
    payload: Omit<Fleet, 'id' | 'businessId' | 'createdAt' | 'updatedAt'>,
  ): Observable<Fleet> {
    const stamp = mockDb.stamp();
    const fleet: Fleet = {
      ...payload,
      id: mockDb.id('fleet'),
      businessId,
      createdAt: stamp,
      updatedAt: stamp,
    };
    mockDb.fleets.unshift(fleet);
    return of(fleet).pipe(delay(200));
  }

  update(businessId: string, id: string, payload: Partial<Fleet>): Observable<Fleet> {
    const idx = mockDb.fleets.findIndex((f) => f.businessId === businessId && f.id === id);
    if (idx < 0) {
      return throwError(() => new Error('Flota no encontrada'));
    }
    mockDb.fleets[idx] = {
      ...mockDb.fleets[idx],
      ...payload,
      id,
      businessId,
      updatedAt: mockDb.stamp(),
    };
    return of(mockDb.fleets[idx]).pipe(delay(200));
  }

  assignVehicle(businessId: string, fleetId: string, vehicleId: string): Observable<void> {
    const vehicle = mockDb.vehicles.find((v) => v.businessId === businessId && v.id === vehicleId);
    if (!vehicle) {
      return throwError(() => new Error('Vehículo no encontrado'));
    }
    const stamp = mockDb.stamp();
    mockDb.fleetVehicles
      .filter((fv) => fv.vehicleId === vehicleId && !fv.unassignedAt)
      .forEach((fv) => (fv.unassignedAt = stamp));
    mockDb.fleetVehicles.push({
      id: mockDb.id('fv'),
      businessId,
      fleetId,
      vehicleId,
      assignedAt: stamp,
    });
    vehicle.fleetId = fleetId;
    vehicle.updatedAt = stamp;
    return of(void 0).pipe(delay(150));
  }

  unassignVehicle(businessId: string, fleetId: string, vehicleId: string): Observable<void> {
    const stamp = mockDb.stamp();
    mockDb.fleetVehicles
      .filter((fv) => fv.fleetId === fleetId && fv.vehicleId === vehicleId && !fv.unassignedAt)
      .forEach((fv) => (fv.unassignedAt = stamp));
    const vehicle = mockDb.vehicles.find((v) => v.id === vehicleId && v.businessId === businessId);
    if (vehicle) {
      vehicle.fleetId = null;
      vehicle.updatedAt = stamp;
    }
    return of(void 0).pipe(delay(150));
  }

  getSummary(businessId: string, fleetId: string): Observable<FleetSummary> {
    const fleet = mockDb.fleets.find((f) => f.businessId === businessId && f.id === fleetId);
    if (!fleet) {
      return throwError(() => new Error('Flota no encontrada'));
    }
    const vehicleIds = mockDb.vehicles
      .filter((v) => v.businessId === businessId && v.fleetId === fleetId)
      .map((v) => v.id);
    const schedules = mockDb.maintenanceSchedules.filter((s) => vehicleIds.includes(s.vehicleId));
    const overdue = schedules.filter((s) => s.status === 'OVERDUE').length;
    const upcoming = schedules.filter((s) => s.status === 'UPCOMING').length;
    const onTrack = Math.max(vehicleIds.length - overdue - upcoming, 0);
    return of({
      fleet,
      vehicleCount: vehicleIds.length,
      onTrack,
      upcoming,
      overdue,
    }).pipe(delay(150));
  }
}
