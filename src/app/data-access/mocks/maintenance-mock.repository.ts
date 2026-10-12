import { Injectable } from '@angular/core';
import { delay, Observable, of } from 'rxjs';
import { MaintenanceRepository } from '../repositories/maintenance.repository';
import { MaintenanceSchedule } from '../models';
import { mockDb } from './mock-db';

@Injectable()
export class MaintenanceMockRepository extends MaintenanceRepository {
  list(businessId: string, vehicleId?: string): Observable<MaintenanceSchedule[]> {
    let items = mockDb.maintenanceSchedules.filter((m) => m.businessId === businessId);
    if (vehicleId) {
      items = items.filter((m) => m.vehicleId === vehicleId);
    }
    return of(items).pipe(delay(120));
  }

  upsert(
    businessId: string,
    payload: Omit<MaintenanceSchedule, 'id' | 'businessId' | 'createdAt' | 'updatedAt'> & {
      id?: string;
    },
  ): Observable<MaintenanceSchedule> {
    const stamp = mockDb.stamp();
    if (payload.id) {
      const idx = mockDb.maintenanceSchedules.findIndex((m) => m.id === payload.id);
      if (idx >= 0) {
        mockDb.maintenanceSchedules[idx] = {
          ...mockDb.maintenanceSchedules[idx],
          ...payload,
          businessId,
          updatedAt: stamp,
        };
        return of(mockDb.maintenanceSchedules[idx]).pipe(delay(150));
      }
    }
    const created: MaintenanceSchedule = {
      ...(payload as Omit<MaintenanceSchedule, 'id' | 'businessId' | 'createdAt' | 'updatedAt'>),
      id: mockDb.id('ms'),
      businessId,
      createdAt: stamp,
      updatedAt: stamp,
    };
    mockDb.maintenanceSchedules.unshift(created);
    return of(created).pipe(delay(150));
  }

  evaluate(businessId: string): Observable<MaintenanceSchedule[]> {
    const stamp = mockDb.stamp();
    const today = stamp.slice(0, 10);
    for (const schedule of mockDb.maintenanceSchedules.filter((m) => m.businessId === businessId)) {
      const vehicle = mockDb.vehicles.find((v) => v.id === schedule.vehicleId);
      if (!vehicle || schedule.status === 'DONE' || schedule.status === 'CANCELLED') {
        continue;
      }
      const kmDue =
        schedule.nextDueMileage != null && vehicle.currentMileage >= schedule.nextDueMileage;
      const dateDue = schedule.nextDueDate != null && today >= schedule.nextDueDate;
      const kmUpcoming =
        schedule.nextDueMileage != null &&
        vehicle.currentMileage >= schedule.nextDueMileage - 1000;
      const dateUpcoming =
        schedule.nextDueDate != null &&
        (() => {
          const d = new Date(schedule.nextDueDate);
          d.setDate(d.getDate() - 15);
          return today >= d.toISOString().slice(0, 10);
        })();

      if (schedule.ruleType === 'MILEAGE' && kmDue) {
        schedule.status = 'OVERDUE';
      } else if (schedule.ruleType === 'TIME' && dateDue) {
        schedule.status = 'OVERDUE';
      } else if (schedule.ruleType === 'WHICHEVER_FIRST' && (kmDue || dateDue)) {
        schedule.status = 'OVERDUE';
      } else if (kmUpcoming || dateUpcoming) {
        schedule.status = 'UPCOMING';
      } else {
        schedule.status = 'SCHEDULED';
      }
      schedule.updatedAt = stamp;
    }
    return of(mockDb.maintenanceSchedules.filter((m) => m.businessId === businessId)).pipe(
      delay(150),
    );
  }
}
