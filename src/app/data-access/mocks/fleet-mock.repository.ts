/**
 * Mock de flotas: busca, filtra, ordena y pagina el conjunto completo.
 *
 * `list` no recorre vehículos hacia la UI: proyecta `customerName` y
 * `vehicleCount`. El retraso simula red; no hay HttpRepository aún.
 *
 * Relacionados: docs/api-contracts/04-fleets.md.
 */
import { Injectable } from '@angular/core';
import { delay, Observable, of, throwError } from 'rxjs';
import { FleetRepository } from '../repositories/fleet.repository';
import {
  customerDisplayName,
  Fleet,
  FleetListSortBy,
  FleetSummary,
  ListQuery,
  Paginated,
} from '../models';
import { mockDb } from './mock-db';

const DEFAULT_PAGE_SIZE = 25;
const SORT_FIELDS: readonly FleetListSortBy[] = ['name', 'customerName', 'vehicleCount', 'status'];

@Injectable()
export class FleetMockRepository extends FleetRepository {
  list(businessId: string, query: ListQuery = {}): Observable<Paginated<Fleet>> {
    const projected = mockDb.fleets
      .filter((fleet) => fleet.businessId === businessId)
      .map((fleet) => this.project(fleet));

    let items = projected;
    if (query.status) {
      items = items.filter((fleet) => fleet.status === query.status);
    }
    if (query.search) {
      const needle = query.search.toLowerCase();
      items = items.filter(
        (fleet) =>
          fleet.name.toLowerCase().includes(needle) ||
          (fleet.customerName ?? '').toLowerCase().includes(needle) ||
          (fleet.description ?? '').toLowerCase().includes(needle),
      );
    }

    const sortBy = SORT_FIELDS.includes(query.sortBy as FleetListSortBy)
      ? (query.sortBy as FleetListSortBy)
      : 'name';
    const dir = query.sortDir === 'desc' ? -1 : 1;
    items = [...items].sort((a, b) => compareFleets(a, b, sortBy) * dir);

    const pageSize = query.pageSize && query.pageSize > 0 ? query.pageSize : DEFAULT_PAGE_SIZE;
    const page = query.page && query.page > 0 ? query.page : 1;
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
    return item
      ? of(this.project(item)).pipe(delay(100))
      : throwError(() => new Error('Flota no encontrada'));
  }

  create(
    businessId: string,
    payload: Omit<Fleet, 'id' | 'businessId' | 'createdAt' | 'updatedAt'>,
  ): Observable<Fleet> {
    const stamp = mockDb.stamp();
    const fleet: Fleet = {
      customerId: payload.customerId,
      name: payload.name,
      description: payload.description,
      status: payload.status,
      id: mockDb.id('fleet'),
      businessId,
      createdAt: stamp,
      updatedAt: stamp,
    };
    mockDb.fleets.unshift(fleet);
    return of(this.project(fleet)).pipe(delay(200));
  }

  update(businessId: string, id: string, payload: Partial<Fleet>): Observable<Fleet> {
    const idx = mockDb.fleets.findIndex((f) => f.businessId === businessId && f.id === id);
    if (idx < 0) {
      return throwError(() => new Error('Flota no encontrada'));
    }
    const next: Fleet = {
      ...mockDb.fleets[idx],
      ...payload,
      id,
      businessId,
      updatedAt: mockDb.stamp(),
    };
    delete next.customerName;
    delete next.vehicleCount;
    mockDb.fleets[idx] = next;
    return of(this.project(mockDb.fleets[idx])).pipe(delay(200));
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
    const assigned = mockDb.vehicles.filter(
      (v) => v.businessId === businessId && v.fleetId === fleetId,
    );
    let onTrack = 0;
    let upcoming = 0;
    let overdue = 0;
    for (const vehicle of assigned) {
      const schedules = mockDb.maintenanceSchedules.filter((s) => s.vehicleId === vehicle.id);
      if (schedules.some((s) => s.status === 'OVERDUE')) {
        overdue += 1;
      } else if (schedules.some((s) => s.status === 'UPCOMING')) {
        upcoming += 1;
      } else {
        onTrack += 1;
      }
    }
    return of({
      fleet: this.project(fleet),
      vehicleCount: assigned.length,
      onTrack,
      upcoming,
      overdue,
      vehicles: assigned.map((v) => ({
        id: v.id,
        plate: v.plate,
        brand: v.brand,
        line: v.line,
        status: v.status,
      })),
    }).pipe(delay(150));
  }

  private project(fleet: Fleet): Fleet {
    const customer = mockDb.customers.find((c) => c.id === fleet.customerId);
    return {
      ...fleet,
      customerName: customer ? customerDisplayName(customer) : fleet.customerId,
      vehicleCount: mockDb.vehicles.filter((v) => v.fleetId === fleet.id).length,
    };
  }
}

function compareFleets(a: Fleet, b: Fleet, sortBy: FleetListSortBy): number {
  if (sortBy === 'vehicleCount') {
    return (a.vehicleCount ?? 0) - (b.vehicleCount ?? 0);
  }
  const left = sortValue(a, sortBy);
  const right = sortValue(b, sortBy);
  return left.localeCompare(right, 'es');
}

function sortValue(fleet: Fleet, sortBy: Exclude<FleetListSortBy, 'vehicleCount'>): string {
  if (sortBy === 'customerName') {
    return fleet.customerName ?? '';
  }
  if (sortBy === 'status') {
    return fleet.status;
  }
  return fleet.name;
}
