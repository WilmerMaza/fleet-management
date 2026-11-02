/**
 * Mock de vehículos. `getLifeHistory` proyecta actores (quién registró, operó,
 * técnico) desde FKs de la orden y nombres de `mockDb.users`.
 *
 * Relacionados: docs/api-contracts/03-vehicles.md, 07-audit.md.
 */
import { Injectable } from '@angular/core';
import { delay, Observable, of, throwError } from 'rxjs';
import { VehicleRepository } from '../repositories/vehicle.repository';
import {
  MaintenanceScheduleStatus,
  VehicleListQuery,
  Paginated,
  ServiceOrderStatus,
  Vehicle,
  VehicleLifeHistory,
  VehicleLifeHistoryItem,
  VehicleMileageLog,
} from '../models';
import { mockDb } from './mock-db';

@Injectable()
export class VehicleMockRepository extends VehicleRepository {
  list(businessId: string, query: VehicleListQuery = {}): Observable<Paginated<Vehicle>> {
    let items = mockDb.vehicles.filter((v) => v.businessId === businessId);
    if (query.status) {
      items = items.filter((v) => v.status === query.status);
    }
    if (query.customerId) {
      items = items.filter((v) => v.customerId === query.customerId);
    }
    if (query.fleetId) {
      items = items.filter((v) => v.fleetId === query.fleetId);
    }
    if (query.plate) {
      items = items.filter((v) => v.plate.toLowerCase().includes(query.plate!.toLowerCase()));
    }
    if (query.search) {
      const q = query.search.toLowerCase();
      items = items.filter(
        (v) =>
          v.plate.toLowerCase().includes(q) ||
          v.brand.toLowerCase().includes(q) ||
          v.line.toLowerCase().includes(q) ||
          (v.vin ?? '').toLowerCase().includes(q),
      );
    }
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 20;
    const start = (page - 1) * pageSize;
    return of({
      items: items.slice(start, start + pageSize),
      total: items.length,
      page,
      pageSize,
    }).pipe(delay(200));
  }

  getById(businessId: string, id: string): Observable<Vehicle> {
    const item = mockDb.vehicles.find((v) => v.businessId === businessId && v.id === id);
    return item ? of(item).pipe(delay(100)) : throwError(() => new Error('Vehículo no encontrado'));
  }

  create(
    businessId: string,
    payload: Omit<Vehicle, 'id' | 'businessId' | 'createdAt' | 'updatedAt'>,
  ): Observable<Vehicle> {
    const stamp = mockDb.stamp();
    const vehicle: Vehicle = {
      ...payload,
      id: mockDb.id('veh'),
      businessId,
      plate: payload.plate.toUpperCase(),
      createdAt: stamp,
      updatedAt: stamp,
    };
    mockDb.vehicles.unshift(vehicle);
    mockDb.mileageLogs.unshift({
      id: mockDb.id('ml'),
      businessId,
      vehicleId: vehicle.id,
      mileage: vehicle.currentMileage,
      recordedAt: stamp,
      source: 'MANUAL',
    });
    return of(vehicle).pipe(delay(200));
  }

  update(businessId: string, id: string, payload: Partial<Vehicle>): Observable<Vehicle> {
    const idx = mockDb.vehicles.findIndex((v) => v.businessId === businessId && v.id === id);
    if (idx < 0) {
      return throwError(() => new Error('Vehículo no encontrado'));
    }
    const prev = mockDb.vehicles[idx];
    const next: Vehicle = {
      ...prev,
      ...payload,
      id,
      businessId,
      plate: (payload.plate ?? prev.plate).toUpperCase(),
      updatedAt: mockDb.stamp(),
    };
    if (payload.currentMileage != null && payload.currentMileage !== prev.currentMileage) {
      mockDb.mileageLogs.unshift({
        id: mockDb.id('ml'),
        businessId,
        vehicleId: id,
        mileage: payload.currentMileage,
        recordedAt: mockDb.stamp(),
        source: 'MANUAL',
      });
    }
    mockDb.vehicles[idx] = next;
    return of(next).pipe(delay(200));
  }

  getLifeHistory(businessId: string, id: string): Observable<VehicleLifeHistory> {
    const vehicle = mockDb.vehicles.find((v) => v.businessId === businessId && v.id === id);
    if (!vehicle) {
      return throwError(() => new Error('Vehículo no encontrado'));
    }
    const items: VehicleLifeHistoryItem[] = [];

    for (const order of mockDb.serviceOrders.filter((o) => o.vehicleId === id)) {
      items.push({
        id: order.id,
        type: 'SERVICE',
        title: `Orden ${order.orderNumber} — ${orderStatusLabel(order.status)}`,
        description: order.items.map((i) => i.serviceTypeName).join(', '),
        occurredAt: order.closedAt || order.openedAt,
        registeredAt: order.createdAt,
        mileage: order.mileage,
        relatedEntityType: 'SERVICE_ORDER',
        relatedEntityId: order.id,
        actorUserId: order.createdBy,
        actorName: mockDb.userName(order.createdBy),
        operatorUserId: order.operatorUserId,
        operatorName: mockDb.userName(order.operatorUserId),
        technicianUserId: order.technicianUserId,
        technicianName: mockDb.userName(order.technicianUserId),
        closedByUserId: order.closedByUserId,
        closedByName: mockDb.userName(order.closedByUserId),
      });
    }

    for (const m of mockDb.maintenanceSchedules.filter((s) => s.vehicleId === id)) {
      items.push({
        id: m.id,
        type: 'MAINTENANCE',
        title: `Mantenimiento ${m.serviceTypeCode} — ${maintenanceStatusLabel(m.status)}`,
        description: [
          m.nextDueMileage != null ? `Próx. ${m.nextDueMileage} km` : null,
          m.nextDueDate ? `Próx. ${m.nextDueDate}` : null,
        ]
          .filter(Boolean)
          .join(' · '),
        occurredAt: m.updatedAt,
        mileage: m.nextDueMileage ?? undefined,
        relatedEntityType: 'MAINTENANCE_SCHEDULE',
        relatedEntityId: m.id,
      });
    }

    for (const a of mockDb.attachments.filter(
      (x) => x.entityType === 'VEHICLE' && x.entityId === id,
    )) {
      items.push({
        id: a.id,
        type: 'EVIDENCE',
        title: a.label || a.fileName,
        occurredAt: a.uploadedAt,
        relatedEntityType: 'ATTACHMENT',
        relatedEntityId: a.id,
        actorUserId: a.uploadedBy,
        actorName: a.uploadedByName || mockDb.userName(a.uploadedBy),
      });
    }

    for (const log of mockDb.mileageLogs.filter((l) => l.vehicleId === id)) {
      items.push({
        id: log.id,
        type: 'MILEAGE',
        title: `Kilometraje ${log.mileage.toLocaleString('es-CO')} km`,
        occurredAt: log.recordedAt,
        mileage: log.mileage,
        actorUserId: log.recordedBy,
        actorName: mockDb.userName(log.recordedBy),
      });
    }

    items.sort((a, b) => (a.occurredAt < b.occurredAt ? 1 : -1));
    return of({ vehicle, items }).pipe(delay(200));
  }

  listMileageLogs(businessId: string, vehicleId: string): Observable<VehicleMileageLog[]> {
    return of(
      mockDb.mileageLogs.filter((l) => l.businessId === businessId && l.vehicleId === vehicleId),
    ).pipe(delay(100));
  }
}

const ORDER_STATUS_ES: Record<ServiceOrderStatus, string> = {
  DRAFT: 'Borrador',
  OPEN: 'Abierta',
  IN_PROGRESS: 'En progreso',
  COMPLETED: 'Completada',
  CANCELLED: 'Cancelada',
};

const MAINT_STATUS_ES: Record<MaintenanceScheduleStatus, string> = {
  SCHEDULED: 'Programado',
  UPCOMING: 'Próximo',
  OVERDUE: 'Vencido',
  DONE: 'Hecho',
  CANCELLED: 'Cancelado',
};

function orderStatusLabel(status: ServiceOrderStatus): string {
  return ORDER_STATUS_ES[status] ?? status;
}

function maintenanceStatusLabel(status: MaintenanceScheduleStatus): string {
  return MAINT_STATUS_ES[status] ?? status;
}
