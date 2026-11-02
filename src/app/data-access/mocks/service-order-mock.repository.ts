/**
 * Mock de órdenes: pagina tras filtrar y ordenar el conjunto, persiste
 * actores y escribe `audit_logs` en create/status/complete.
 *
 * Relacionados: docs/api-contracts/06-service-orders.md, 07-audit.md.
 */
import { Injectable } from '@angular/core';
import { delay, Observable, of, throwError } from 'rxjs';
import {
  AddServiceOrderItemPayload,
  CreateServiceOrderPayload,
  OrderActor,
  ServiceOrderRepository,
} from '../repositories/service-order.repository';
import {
  AuditLog,
  customerDisplayName,
  ListSortDir,
  Paginated,
  quantityToConsume,
  SERVICE_ORDER_TRANSITIONS,
  ServiceAuthorizationStatus,
  ServiceItemExecutionStatus,
  ServiceOrder,
  ServiceOrderItem,
  ServiceOrderListQuery,
  ServiceOrderListSortBy,
  ServiceOrderProductUsage,
  ServiceOrderStatus,
} from '../models';
import { mockDb } from './mock-db';
import { matchesServiceOrderSearch } from './service-order-search';

@Injectable()
export class ServiceOrderMockRepository extends ServiceOrderRepository {
  list(businessId: string, query: ServiceOrderListQuery = {}): Observable<Paginated<ServiceOrder>> {
    let items = mockDb.serviceOrders
      .filter((o) => o.businessId === businessId)
      .filter((o) => (query.status ? o.status === query.status : true))
      .filter((o) => (query.vehicleId ? o.vehicleId === query.vehicleId : true))
      .filter((o) => matchesServiceOrderSearch(o, query.search));
    const sortBy = query.sortBy ?? 'openedAt';
    const sortDir = query.sortDir ?? 'desc';
    items = [...items].sort((a, b) => compareOrders(a, b, sortBy, sortDir));
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 25;
    const start = (page - 1) * pageSize;
    return of({
      items: items.slice(start, start + pageSize).map(enrichOrder),
      total: items.length,
      page,
      pageSize,
    }).pipe(delay(200));
  }

  getById(businessId: string, id: string): Observable<ServiceOrder> {
    const item = mockDb.serviceOrders.find((o) => o.businessId === businessId && o.id === id);
    return item
      ? of(enrichOrder(item)).pipe(delay(100))
      : throwError(() => new Error('Orden no encontrada'));
  }

  listActivity(businessId: string, orderId: string): Observable<AuditLog[]> {
    const logs = mockDb.auditLogs.filter(
      (log) =>
        log.businessId === businessId &&
        ((log.entityType === 'SERVICE_ORDER' && log.entityId === orderId) ||
          (log.entityType === 'ATTACHMENT' && log.metadata?.parentEntityId === orderId)),
    );
    return of([...logs].sort((a, b) => b.createdAt.localeCompare(a.createdAt))).pipe(delay(80));
  }

  create(businessId: string, payload: CreateServiceOrderPayload): Observable<ServiceOrder> {
    const stamp = mockDb.stamp();
    const createdBy = payload.createdBy || payload.operatorUserId;
    const order: ServiceOrder = {
      ...payload,
      id: mockDb.id('ord'),
      businessId,
      orderNumber: String(mockDb.nextOrderNumber++).padStart(6, '0'),
      closedAt: null,
      createdAt: stamp,
      updatedAt: stamp,
      createdBy,
      updatedBy: createdBy,
    };
    mockDb.serviceOrders.unshift(order);
    mockDb.writeAudit({
      businessId,
      actorUserId: createdBy || 'user-admin',
      action: 'SERVICE_ORDER_CREATED',
      entityType: 'SERVICE_ORDER',
      entityId: order.id,
      createdAt: stamp,
      metadata: {
        orderNumber: order.orderNumber,
        vehicleId: order.vehicleId,
        customerId: order.customerId,
        mileage: order.mileage,
        openedAt: order.openedAt,
        createdByUserId: createdBy,
        createdByName: mockDb.userName(createdBy),
        operatorUserId: order.operatorUserId,
        operatorName: mockDb.userName(order.operatorUserId),
        technicianUserId: order.technicianUserId,
        technicianName: mockDb.userName(order.technicianUserId),
      },
    });
    return of(enrichOrder(order)).pipe(delay(250));
  }

  update(businessId: string, id: string, payload: Partial<ServiceOrder>): Observable<ServiceOrder> {
    const idx = mockDb.serviceOrders.findIndex((o) => o.businessId === businessId && o.id === id);
    if (idx < 0) {
      return throwError(() => new Error('Orden no encontrada'));
    }
    if (
      mockDb.serviceOrders[idx].status === 'COMPLETED' ||
      mockDb.serviceOrders[idx].status === 'CANCELLED'
    ) {
      return throwError(() => new Error('No se puede editar una orden cerrada'));
    }
    const {
      vehiclePlate: _plate,
      vehicleLabel: _label,
      customerName: _customer,
      technicianName: _tech,
      ...rest
    } = payload;
    mockDb.serviceOrders[idx] = {
      ...mockDb.serviceOrders[idx],
      ...rest,
      id,
      businessId,
      updatedAt: mockDb.stamp(),
    };
    return of(enrichOrder(mockDb.serviceOrders[idx])).pipe(delay(200));
  }

  changeStatus(
    businessId: string,
    id: string,
    status: ServiceOrderStatus,
  ): Observable<ServiceOrder> {
    const idx = mockDb.serviceOrders.findIndex((o) => o.businessId === businessId && o.id === id);
    if (idx < 0) {
      return throwError(() => new Error('Orden no encontrada'));
    }
    const current = mockDb.serviceOrders[idx];
    if (status === 'COMPLETED') {
      return this.complete(businessId, id);
    }
    if (!SERVICE_ORDER_TRANSITIONS[current.status].includes(status)) {
      return throwError(() => new Error(`Transición inválida: ${current.status} → ${status}`));
    }
    const stamp = mockDb.stamp();
    mockDb.serviceOrders[idx] = {
      ...current,
      status,
      updatedAt: stamp,
      updatedBy: current.operatorUserId || current.createdBy,
    };
    mockDb.writeAudit({
      businessId,
      actorUserId: current.operatorUserId || current.createdBy || 'user-admin',
      action: 'SERVICE_ORDER_STATUS_CHANGED',
      entityType: 'SERVICE_ORDER',
      entityId: current.id,
      createdAt: stamp,
      metadata: {
        orderNumber: current.orderNumber,
        fromStatus: current.status,
        toStatus: status,
      },
    });
    return of(enrichOrder(mockDb.serviceOrders[idx])).pipe(delay(150));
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

    let exits: PlannedExit[];
    try {
      exits = planConsumption(order);
    } catch (error) {
      return throwError(() => error);
    }

    const stamp = mockDb.stamp();

    const vehicle = mockDb.vehicles.find((v) => v.id === order.vehicleId);
    if (vehicle && order.mileage < vehicle.currentMileage) {
      return throwError(() => new Error('El kilometraje no puede ser menor al actual'));
    }

    if (vehicle) {
      vehicle.currentMileage = order.mileage;
      vehicle.updatedAt = stamp;
      mockDb.mileageLogs.unshift({
        id: mockDb.id('ml'),
        businessId,
        vehicleId: vehicle.id,
        mileage: order.mileage,
        recordedBy: order.operatorUserId || order.createdBy,
        recordedAt: stamp,
        source: 'SERVICE_ORDER',
        sourceId: order.id,
      });
      mockDb.writeAudit({
        businessId,
        actorUserId: order.operatorUserId || order.createdBy || 'user-admin',
        action: 'MILEAGE_UPDATED',
        entityType: 'VEHICLE',
        entityId: vehicle.id,
        createdAt: stamp,
        metadata: {
          mileage: order.mileage,
          orderNumber: order.orderNumber,
        },
      });
    }

    try {
      for (const exit of exits) {
        mockDb.applyInventoryMovement(businessId, {
          productId: exit.productId,
          type: 'EXIT',
          quantity: exit.quantity,
          reason: `Orden ${order.orderNumber}`,
          relatedEntityType: 'SERVICE_ORDER',
          relatedEntityId: order.id,
          createdBy: order.operatorUserId,
        });
      }
    } catch (error) {
      return throwError(() => error);
    }

    const primaryService = order.items[0] || null;
    if (order.nextMaintenanceMileage || order.nextMaintenanceDate || primaryService) {
      const serviceType =
        mockDb.serviceTypes.find((s) => s.id === primaryService?.serviceTypeId) ||
        mockDb.serviceTypes.find((s) => s.code === primaryService?.serviceTypeCode) ||
        mockDb.serviceTypes[0];
      if (serviceType && (order.nextMaintenanceMileage || order.nextMaintenanceDate)) {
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
            'MILEAGE' | 'TIME' | 'WHICHEVER_FIRST' | 'CUSTOM',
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
    }

    const closedByUserId = order.operatorUserId || order.createdBy;
    mockDb.serviceOrders[idx] = {
      ...order,
      status: 'COMPLETED',
      closedAt: stamp,
      closedByUserId,
      updatedAt: stamp,
      updatedBy: closedByUserId,
    };

    mockDb.writeAudit({
      businessId,
      actorUserId: closedByUserId || 'user-admin',
      action: 'SERVICE_ORDER_COMPLETED',
      entityType: 'SERVICE_ORDER',
      entityId: order.id,
      createdAt: stamp,
      metadata: {
        orderNumber: order.orderNumber,
        vehicleId: order.vehicleId,
        mileage: order.mileage,
        closedAt: stamp,
        fromStatus: order.status,
        operatorUserId: order.operatorUserId,
        operatorName: mockDb.userName(order.operatorUserId),
        technicianUserId: order.technicianUserId,
        technicianName: mockDb.userName(order.technicianUserId),
        closedByUserId,
        closedByName: mockDb.userName(closedByUserId),
      },
    });

    return of(enrichOrder(mockDb.serviceOrders[idx])).pipe(delay(300));
  }

  listAuthorizations(businessId: string, orderId: string) {
    return of(
      mockDb.serviceAuthorizations.filter(
        (item) => item.businessId === businessId && item.serviceOrderId === orderId,
      ),
    ).pipe(delay(40));
  }

  addItem(businessId: string, orderId: string, payload: AddServiceOrderItemPayload) {
    return this.mutate(businessId, orderId, payload, (order, stamp) => {
      if (order.items.some((item) => item.serviceTypeId === payload.serviceTypeId)) {
        throw new Error('Ese servicio ya está en la orden');
      }
      const item: ServiceOrderItem = {
        id: mockDb.id('oi'),
        serviceTypeId: payload.serviceTypeId,
        serviceTypeCode: payload.serviceTypeCode,
        serviceTypeName: payload.serviceTypeName,
        origin: 'ADDITIONAL',
        executionStatus: 'PENDING_AUTHORIZATION',
        productUsages: payload.productUsages.map(sealUsage),
      };
      order.items = [...order.items, item];
      this.auditLine(businessId, order, payload, stamp, 'ORDER_ITEM_ADDED', {
        serviceTypeName: item.serviceTypeName,
      });
    });
  }

  addProductUsage(
    businessId: string,
    orderId: string,
    itemId: string,
    usage: ServiceOrderProductUsage,
    actor: OrderActor,
  ) {
    return this.mutate(businessId, orderId, actor, (order, stamp) => {
      const item = requireItem(order, itemId);
      const sealed = sealUsage(usage);
      const existing = item.productUsages.find((line) => line.productId === sealed.productId);
      if (existing) {
        const planned = plannedOf(existing) + plannedOf(sealed);
        Object.assign(existing, { quantity: planned, plannedQuantity: planned });
      } else {
        item.productUsages = [...item.productUsages, sealed];
      }
      this.auditLine(businessId, order, actor, stamp, 'ORDER_PRODUCT_CHANGED', {
        productId: sealed.productId,
        productName: sealed.productName,
        serviceTypeName: item.serviceTypeName,
      });
    });
  }

  updateProductUsage(
    businessId: string,
    orderId: string,
    itemId: string,
    productId: string,
    patch: Partial<ServiceOrderProductUsage>,
    actor: OrderActor,
  ) {
    return this.mutate(businessId, orderId, actor, (order, stamp) => {
      const item = requireItem(order, itemId);
      const usage = requireUsage(item, productId);
      const planned = patch.plannedQuantity ?? patch.quantity;
      if (planned != null) {
        if (planned <= 0) {
          throw new Error('La cantidad prevista debe ser mayor que cero');
        }
        usage.quantity = planned;
        usage.plannedQuantity = planned;
      }
      if (patch.productId && patch.productId !== productId) {
        usage.productId = patch.productId;
        usage.productName = patch.productName ?? usage.productName;
        usage.sku = patch.sku;
        usage.unit = patch.unit ?? usage.unit;
        usage.unitPrice = patch.unitPrice;
        usage.source = 'MANUAL';
        usage.suggestionId = undefined;
        usage.ruleId = undefined;
      }
      this.auditLine(businessId, order, actor, stamp, 'ORDER_PRODUCT_CHANGED', {
        productId: usage.productId,
        productName: usage.productName,
        serviceTypeName: item.serviceTypeName,
      });
    });
  }

  removeProductUsage(
    businessId: string,
    orderId: string,
    itemId: string,
    productId: string,
    actor: OrderActor,
  ) {
    return this.mutate(businessId, orderId, actor, (order, stamp) => {
      const item = requireItem(order, itemId);
      const usage = requireUsage(item, productId);
      item.productUsages = item.productUsages.filter((line) => line.productId !== productId);
      this.auditLine(businessId, order, actor, stamp, 'ORDER_PRODUCT_CHANGED', {
        productId,
        productName: usage.productName,
        serviceTypeName: item.serviceTypeName,
      });
    });
  }

  recordConsumption(
    businessId: string,
    orderId: string,
    itemId: string,
    productId: string,
    consumedQuantity: number,
    unusedQuantity: number,
    actor: OrderActor,
  ) {
    return this.mutate(businessId, orderId, actor, (order, stamp) => {
      if (consumedQuantity < 0 || unusedQuantity < 0) {
        throw new Error('Las cantidades no pueden ser negativas');
      }
      const item = requireItem(order, itemId);
      const usage = requireUsage(item, productId);
      usage.consumedQuantity = consumedQuantity;
      usage.unusedQuantity = unusedQuantity;
      this.auditLine(businessId, order, actor, stamp, 'CONSUMPTION_RECORDED', {
        productId,
        productName: usage.productName,
        serviceTypeName: item.serviceTypeName,
      });
    });
  }

  recordItemResult(
    businessId: string,
    orderId: string,
    itemId: string,
    status: Extract<ServiceItemExecutionStatus, 'DONE' | 'NOT_PERFORMED'>,
    actor: OrderActor,
  ) {
    return this.mutate(businessId, orderId, actor, (order, stamp) => {
      const item = requireItem(order, itemId);
      if (status === 'DONE') {
        assertItemExecutable({
          ...item,
          executionStatus: item.origin === 'ADDITIONAL' ? 'DONE' : item.executionStatus,
        });
        if (item.origin === 'ADDITIONAL') {
          const auth = mockDb.serviceAuthorizations.find(
            (entry) => entry.id === item.authorizationId,
          );
          if (!auth || auth.status !== 'APPROVED') {
            throw new Error(
              `El servicio ${item.serviceTypeName} requiere autorización antes de ejecutarse`,
            );
          }
        }
      }
      item.executionStatus = status;
      this.auditLine(businessId, order, actor, stamp, 'SERVICE_ITEM_RESULT', {
        serviceTypeName: item.serviceTypeName,
        toStatus: status,
      });
    });
  }

  requestAuthorization(
    businessId: string,
    orderId: string,
    itemId: string,
    actor: OrderActor,
    note?: string,
  ) {
    return this.mutate(businessId, orderId, actor, (order, stamp) => {
      const item = requireItem(order, itemId);
      if (item.origin !== 'ADDITIONAL') {
        throw new Error('Solo los servicios agregados durante la ejecución requieren autorización');
      }
      const authorization = {
        id: mockDb.id('authz'),
        businessId,
        serviceOrderId: order.id,
        serviceOrderItemId: item.id,
        status: 'REQUESTED' as const,
        note,
        requestedBy: actor.actorUserId,
        requestedAt: stamp,
      };
      mockDb.serviceAuthorizations.unshift(authorization);
      item.authorizationId = authorization.id;
      item.executionStatus = 'PENDING_AUTHORIZATION';
      this.auditLine(businessId, order, actor, stamp, 'SERVICE_AUTHORIZATION_REQUESTED', {
        serviceTypeName: item.serviceTypeName,
      });
    });
  }

  decideAuthorization(
    businessId: string,
    orderId: string,
    authorizationId: string,
    decision: Extract<ServiceAuthorizationStatus, 'APPROVED' | 'REJECTED'>,
    actor: OrderActor,
    note?: string,
  ) {
    return this.mutate(businessId, orderId, actor, (order, stamp) => {
      const authorization = mockDb.serviceAuthorizations.find(
        (entry) =>
          entry.businessId === businessId &&
          entry.id === authorizationId &&
          entry.serviceOrderId === order.id,
      );
      if (!authorization || authorization.status !== 'REQUESTED') {
        throw new Error('No hay una autorización pendiente');
      }
      authorization.status = decision;
      authorization.decidedBy = actor.actorUserId;
      authorization.decidedAt = stamp;
      authorization.decisionNote = note;
      const item = requireItem(order, authorization.serviceOrderItemId);
      item.executionStatus = decision === 'APPROVED' ? 'AUTHORIZED' : 'PENDING_AUTHORIZATION';
      this.auditLine(businessId, order, actor, stamp, 'SERVICE_AUTHORIZATION_DECIDED', {
        serviceTypeName: item.serviceTypeName,
        toStatus: decision,
      });
    });
  }

  private mutate(
    businessId: string,
    orderId: string,
    actor: OrderActor,
    change: (order: ServiceOrder, stamp: string) => void,
  ) {
    try {
      const idx = requireEditable(businessId, orderId);
      const stamp = mockDb.stamp();
      change(mockDb.serviceOrders[idx], stamp);
      mockDb.serviceOrders[idx] = {
        ...mockDb.serviceOrders[idx],
        updatedAt: stamp,
        updatedBy: actor.actorUserId,
      };
      return of(enrichOrder(mockDb.serviceOrders[idx])).pipe(delay(120));
    } catch (error) {
      return throwError(() => error);
    }
  }

  private auditLine(
    businessId: string,
    order: ServiceOrder,
    actor: OrderActor,
    stamp: string,
    action: AuditLog['action'],
    metadata: AuditLog['metadata'],
  ): void {
    mockDb.writeAudit({
      businessId,
      actorUserId: actor.actorUserId,
      action,
      entityType: 'SERVICE_ORDER',
      entityId: order.id,
      createdAt: stamp,
      metadata: {
        orderNumber: order.orderNumber,
        actorName: actor.actorName,
        ...metadata,
      },
    });
  }
}

function enrichOrder(order: ServiceOrder): ServiceOrder {
  const vehicle = mockDb.vehicles.find((v) => v.id === order.vehicleId);
  const customer = mockDb.customers.find((c) => c.id === order.customerId);
  return {
    ...order,
    vehiclePlate: vehicle?.plate,
    vehicleLabel: vehicle ? `${vehicle.plate} · ${vehicle.brand} ${vehicle.line}` : undefined,
    customerName: customer ? customerDisplayName(customer) : undefined,
    technicianName: mockDb.userName(order.technicianUserId),
  };
}

interface PlannedExit {
  productId: string;
  quantity: number;
}

function planConsumption(order: ServiceOrder): PlannedExit[] {
  const exits: PlannedExit[] = [];
  const demand = new Map<string, { name: string; quantity: number }>();
  for (const item of order.items) {
    assertItemExecutable(item);
    if (item.executionStatus === 'NOT_PERFORMED') {
      continue;
    }
    for (const usage of item.productUsages) {
      const quantity = quantityToConsume(usage);
      if (quantity <= 0) {
        continue;
      }
      const product = mockDb.products.find(
        (entry) => entry.id === usage.productId && entry.businessId === order.businessId,
      );
      if (!product) {
        throw new Error(`Producto ${usage.productName} no encontrado`);
      }
      exits.push({ productId: product.id, quantity });
      const current = demand.get(product.id) ?? { name: product.name, quantity: 0 };
      current.quantity += quantity;
      demand.set(product.id, current);
    }
  }
  for (const [productId, need] of demand) {
    const product = mockDb.products.find((entry) => entry.id === productId);
    if (!product || product.stock < need.quantity) {
      throw new Error(`Stock insuficiente de ${need.name} (disp: ${product?.stock ?? 0})`);
    }
  }
  return exits;
}

function assertItemExecutable(item: ServiceOrderItem): void {
  if (item.executionStatus === 'NOT_PERFORMED') {
    return;
  }
  if (item.origin !== 'ADDITIONAL' && item.executionStatus !== 'PENDING_AUTHORIZATION') {
    return;
  }
  const allowed = item.executionStatus === 'AUTHORIZED' || item.executionStatus === 'DONE';
  const auth = mockDb.serviceAuthorizations.find((entry) => entry.id === item.authorizationId);
  if (!allowed || !auth || auth.status !== 'APPROVED') {
    throw new Error(
      `El servicio ${item.serviceTypeName} requiere autorización antes de ejecutarse`,
    );
  }
}

function sealUsage(usage: ServiceOrderProductUsage): ServiceOrderProductUsage {
  const planned = usage.plannedQuantity ?? usage.quantity;
  return {
    ...usage,
    quantity: planned,
    plannedQuantity: planned,
    reservedQuantity: 0,
  };
}

function plannedOf(usage: ServiceOrderProductUsage): number {
  return usage.plannedQuantity ?? usage.quantity;
}

function requireEditable(businessId: string, id: string): number {
  const idx = mockDb.serviceOrders.findIndex(
    (order) => order.businessId === businessId && order.id === id,
  );
  if (idx < 0) {
    throw new Error('Orden no encontrada');
  }
  const status = mockDb.serviceOrders[idx].status;
  if (status === 'COMPLETED' || status === 'CANCELLED') {
    throw new Error('No se puede editar una orden cerrada');
  }
  return idx;
}

function requireItem(order: ServiceOrder, itemId: string): ServiceOrderItem {
  const item = order.items.find((entry) => entry.id === itemId);
  if (!item) {
    throw new Error('Servicio no encontrado en la orden');
  }
  return item;
}

function requireUsage(item: ServiceOrderItem, productId: string): ServiceOrderProductUsage {
  const usage = item.productUsages.find((entry) => entry.productId === productId);
  if (!usage) {
    throw new Error('Producto no encontrado en el servicio');
  }
  return usage;
}

function compareOrders(
  a: ServiceOrder,
  b: ServiceOrder,
  sortBy: ServiceOrderListSortBy,
  sortDir: ListSortDir,
): number {
  const dir = sortDir === 'desc' ? -1 : 1;
  let cmp = 0;
  switch (sortBy) {
    case 'orderNumber':
      cmp = a.orderNumber.localeCompare(b.orderNumber, 'es', { numeric: true });
      break;
    case 'status':
      cmp = a.status.localeCompare(b.status, 'es');
      break;
    case 'mileage':
      cmp = a.mileage - b.mileage;
      break;
    case 'updatedAt':
      cmp = a.updatedAt.localeCompare(b.updatedAt);
      break;
    default:
      cmp = a.openedAt.localeCompare(b.openedAt);
  }
  return cmp * dir;
}
