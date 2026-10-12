import { Injectable } from '@angular/core';
import { delay, Observable, of, throwError } from 'rxjs';
import {
  CreateServiceOrderPayload,
  ServiceOrderRepository,
} from '../repositories/service-order.repository';
import { ListQuery, Paginated, ServiceOrder, ServiceOrderStatus } from '../models';
import { mockDb } from './mock-db';

const ALLOWED: Record<ServiceOrderStatus, ServiceOrderStatus[]> = {
  DRAFT: ['OPEN', 'CANCELLED'],
  OPEN: ['IN_PROGRESS', 'CANCELLED'],
  IN_PROGRESS: ['COMPLETED', 'CANCELLED'],
  COMPLETED: [],
  CANCELLED: [],
};

@Injectable()
export class ServiceOrderMockRepository extends ServiceOrderRepository {
  list(
    businessId: string,
    query: ListQuery & { status?: ServiceOrderStatus; vehicleId?: string } = {},
  ): Observable<Paginated<ServiceOrder>> {
    let items = mockDb.serviceOrders.filter((o) => o.businessId === businessId);
    if (query.status) {
      items = items.filter((o) => o.status === query.status);
    }
    if (query.vehicleId) {
      items = items.filter((o) => o.vehicleId === query.vehicleId);
    }
    if (query.search) {
      const q = query.search.toLowerCase();
      items = items.filter((o) => o.orderNumber.toLowerCase().includes(q));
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

  getById(businessId: string, id: string): Observable<ServiceOrder> {
    const item = mockDb.serviceOrders.find((o) => o.businessId === businessId && o.id === id);
    return item ? of(item).pipe(delay(100)) : throwError(() => new Error('Orden no encontrada'));
  }

  create(businessId: string, payload: CreateServiceOrderPayload): Observable<ServiceOrder> {
    const stamp = mockDb.stamp();
    const order: ServiceOrder = {
      ...payload,
      id: mockDb.id('ord'),
      businessId,
      orderNumber: String(mockDb.nextOrderNumber++).padStart(6, '0'),
      closedAt: null,
      createdAt: stamp,
      updatedAt: stamp,
    };
    mockDb.serviceOrders.unshift(order);
    mockDb.auditLogs.unshift({
      id: mockDb.id('audit'),
      businessId,
      actorUserId: payload.operatorUserId || 'user-admin',
      action: 'SERVICE_ORDER_CREATED',
      entityType: 'SERVICE_ORDER',
      entityId: order.id,
      createdAt: stamp,
    });
    return of(order).pipe(delay(250));
  }

  update(businessId: string, id: string, payload: Partial<ServiceOrder>): Observable<ServiceOrder> {
    const idx = mockDb.serviceOrders.findIndex((o) => o.businessId === businessId && o.id === id);
    if (idx < 0) {
      return throwError(() => new Error('Orden no encontrada'));
    }
    if (mockDb.serviceOrders[idx].status === 'COMPLETED' || mockDb.serviceOrders[idx].status === 'CANCELLED') {
      return throwError(() => new Error('No se puede editar una orden cerrada'));
    }
    mockDb.serviceOrders[idx] = {
      ...mockDb.serviceOrders[idx],
      ...payload,
      id,
      businessId,
      updatedAt: mockDb.stamp(),
    };
    return of(mockDb.serviceOrders[idx]).pipe(delay(200));
  }

  changeStatus(businessId: string, id: string, status: ServiceOrderStatus): Observable<ServiceOrder> {
    const idx = mockDb.serviceOrders.findIndex((o) => o.businessId === businessId && o.id === id);
    if (idx < 0) {
      return throwError(() => new Error('Orden no encontrada'));
    }
    const current = mockDb.serviceOrders[idx];
    if (!ALLOWED[current.status].includes(status)) {
      return throwError(
        () => new Error(`Transición inválida: ${current.status} → ${status}`),
      );
    }
    if (status === 'COMPLETED') {
      return this.complete(businessId, id);
    }
    mockDb.serviceOrders[idx] = {
      ...current,
      status,
      updatedAt: mockDb.stamp(),
    };
    return of(mockDb.serviceOrders[idx]).pipe(delay(150));
  }

  complete(businessId: string, id: string): Observable<ServiceOrder> {
    const idx = mockDb.serviceOrders.findIndex((o) => o.businessId === businessId && o.id === id);
    if (idx < 0) {
      return throwError(() => new Error('Orden no encontrada'));
    }
    const order = mockDb.serviceOrders[idx];
    if (!['OPEN', 'IN_PROGRESS'].includes(order.status)) {
      return throwError(() => new Error('Solo órdenes abiertas o en progreso pueden completarse'));
    }

    const stamp = mockDb.stamp();

    // Update vehicle mileage + log
    const vehicle = mockDb.vehicles.find((v) => v.id === order.vehicleId);
    if (vehicle) {
      if (order.mileage < vehicle.currentMileage) {
        return throwError(() => new Error('El kilometraje no puede ser menor al actual'));
      }
      vehicle.currentMileage = order.mileage;
      vehicle.updatedAt = stamp;
      mockDb.mileageLogs.unshift({
        id: mockDb.id('ml'),
        businessId,
        vehicleId: vehicle.id,
        mileage: order.mileage,
        recordedAt: stamp,
        source: 'SERVICE_ORDER',
        sourceId: order.id,
      });
    }

    // Inventory exits
    for (const item of order.items) {
      for (const usage of item.productUsages) {
        const product = mockDb.products.find((p) => p.id === usage.productId);
        if (!product) {
          return throwError(() => new Error(`Producto ${usage.productName} no encontrado`));
        }
        if (product.stock < usage.quantity) {
          return throwError(
            () => new Error(`Stock insuficiente de ${product.name} (disp: ${product.stock})`),
          );
        }
        product.stock -= usage.quantity;
        product.updatedAt = stamp;
        mockDb.inventoryMovements.unshift({
          id: mockDb.id('im'),
          businessId,
          productId: product.id,
          type: 'EXIT',
          quantity: usage.quantity,
          balanceAfter: product.stock,
          reason: `Orden ${order.orderNumber}`,
          relatedEntityType: 'SERVICE_ORDER',
          relatedEntityId: order.id,
          createdAt: stamp,
          createdBy: order.operatorUserId,
        });
      }
    }

    // Maintenance schedule from oil change / configured next
    const oilItem = order.items.find((i) => i.serviceTypeCode === 'CAMBIO_ACEITE');
    const primaryService =
      oilItem ||
      order.items[0] ||
      null;
    if (oilItem || order.nextMaintenanceMileage || order.nextMaintenanceDate) {
      const serviceType =
        mockDb.serviceTypes.find((s) => s.code === (primaryService?.serviceTypeCode || 'CAMBIO_ACEITE')) ||
        mockDb.serviceTypes.find((s) => s.code === 'CAMBIO_ACEITE');
      if (!serviceType) {
        return throwError(() => new Error('No hay tipo de servicio para programar mantenimiento'));
      }
      const everyKm = (serviceType.parameters?.['defaultEveryKm'] as number) || 10000;
      const everyMonths = (serviceType.parameters?.['defaultEveryMonths'] as number) || 6;
      const computedNextMileage = order.nextMaintenanceMileage ?? order.mileage + everyKm;
      const nextDate =
        order.nextMaintenanceDate ??
        (() => {
          const d = new Date(stamp);
          d.setMonth(d.getMonth() + everyMonths);
          return d.toISOString().slice(0, 10);
        })();

      const scheduleCode = serviceType.code;
      const existing = mockDb.maintenanceSchedules.find(
        (m) => m.vehicleId === order.vehicleId && m.serviceTypeCode === scheduleCode,
      );
      const schedulePayload = {
        businessId,
        vehicleId: order.vehicleId,
        serviceTypeId: serviceType.id,
        serviceTypeCode: scheduleCode,
        ruleType: (order.maintenanceRule || 'WHICHEVER_FIRST') as
          | 'MILEAGE'
          | 'TIME'
          | 'WHICHEVER_FIRST'
          | 'CUSTOM',
        everyKm,
        everyMonths,
        nextDueMileage: order.nextMaintenanceMileage ?? computedNextMileage,
        nextDueDate: nextDate,
        lastServiceMileage: order.mileage,
        lastServiceDate: stamp.slice(0, 10),
        status: 'SCHEDULED' as const,
        sourceOrderId: order.id,
      };
      if (existing) {
        Object.assign(existing, schedulePayload, { updatedAt: stamp });
      } else {
        mockDb.maintenanceSchedules.unshift({
          id: mockDb.id('ms'),
          ...schedulePayload,
          createdAt: stamp,
          updatedAt: stamp,
        });
      }

      mockDb.notifications.unshift({
        id: mockDb.id('ntf'),
        businessId,
        channel: 'IN_APP',
        title: `Próximo mantenimiento ${vehicle?.plate ?? ''}`,
        body: `Programado a ${schedulePayload.nextDueMileage} km o ${schedulePayload.nextDueDate}`,
        status: 'PENDING',
        eventType: 'MAINTENANCE_SCHEDULED',
        relatedEntityType: 'VEHICLE',
        relatedEntityId: order.vehicleId,
        createdAt: stamp,
      });
    }

    mockDb.serviceOrders[idx] = {
      ...order,
      status: 'COMPLETED',
      closedAt: stamp,
      updatedAt: stamp,
      nextMaintenanceMileage:
        order.nextMaintenanceMileage ??
        (oilItem ? order.mileage + 10000 : order.nextMaintenanceMileage),
    };

    mockDb.auditLogs.unshift({
      id: mockDb.id('audit'),
      businessId,
      actorUserId: order.operatorUserId || 'user-admin',
      action: 'SERVICE_ORDER_COMPLETED',
      entityType: 'SERVICE_ORDER',
      entityId: order.id,
      createdAt: stamp,
    });

    return of(mockDb.serviceOrders[idx]).pipe(delay(300));
  }
}
