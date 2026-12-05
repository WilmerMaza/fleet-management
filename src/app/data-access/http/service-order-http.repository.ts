/**
 * Órdenes de trabajo contra Nest (contrato 06 + 16 parcial).
 * `POST …/items` crea ADDITIONAL; sugerencias/autorización HTTP aún parciales.
 */
import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, map, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { toApiError } from '../../core/http/api-error';
import {
  AuditLog,
  Paginated,
  ServiceAuthorization,
  ServiceAuthorizationStatus,
  ServiceItemExecutionStatus,
  ServiceOrder,
  ServiceOrderListQuery,
  ServiceOrderProductUsage,
  ServiceOrderStatus,
} from '../models';
import {
  AddServiceOrderItemPayload,
  CreateServiceOrderPayload,
  OrderActor,
  ServiceOrderRepository,
} from '../repositories/service-order.repository';

interface PageDto<T> {
  data: T[];
  meta: { page: number; pageSize: number; total: number };
}

@Injectable()
export class ServiceOrderHttpRepository extends ServiceOrderRepository {
  private readonly http = inject(HttpClient);
  private readonly base = environment.apiBaseUrl;

  list(businessId: string, query: ServiceOrderListQuery = {}): Observable<Paginated<ServiceOrder>> {
    let params = new HttpParams();
    if (query.status) {
      params = params.set('status', query.status);
    }
    if (query.vehicleId) {
      params = params.set('vehicleId', query.vehicleId);
    }
    if (query.search) {
      params = params.set('search', query.search);
    }
    if (query.page) {
      params = params.set('page', String(query.page));
    }
    if (query.pageSize) {
      params = params.set('pageSize', String(query.pageSize));
    }
    if (query.sortBy) {
      params = params.set('sortBy', query.sortBy);
    }
    if (query.sortDir) {
      params = params.set('sortDir', query.sortDir);
    }
    return this.http
      .get<PageDto<ServiceOrder>>(`${this.base}/businesses/${businessId}/service-orders`, {
        params,
      })
      .pipe(
        map((page) => ({
          items: page.data.map(normalizeOrder),
          total: page.meta.total,
          page: page.meta.page,
          pageSize: page.meta.pageSize,
        })),
        catchError((error) => throwError(() => toApiError(error))),
      );
  }

  getById(businessId: string, id: string): Observable<ServiceOrder> {
    return this.http
      .get<ServiceOrder>(`${this.base}/businesses/${businessId}/service-orders/${id}`)
      .pipe(
        map(normalizeOrder),
        catchError((error) => throwError(() => toApiError(error))),
      );
  }

  create(businessId: string, payload: CreateServiceOrderPayload): Observable<ServiceOrder> {
    return this.http
      .post<ServiceOrder>(`${this.base}/businesses/${businessId}/service-orders`, {
        customerId: payload.customerId,
        vehicleId: payload.vehicleId,
        status: payload.status,
        openedAt: payload.openedAt,
        mileage: payload.mileage,
        nextMaintenanceMileage: payload.nextMaintenanceMileage,
        nextMaintenanceDate: payload.nextMaintenanceDate,
        maintenanceRule: payload.maintenanceRule,
        observations: payload.observations,
        operatorUserId: payload.operatorUserId,
        technicianUserId: payload.technicianUserId,
        items: (payload.items ?? []).map((item) => ({
          serviceTypeId: item.serviceTypeId,
          notes: item.notes,
          origin: item.origin,
          executionStatus: item.executionStatus,
          productUsages: (item.productUsages ?? []).map((u) => ({
            productId: u.productId,
            quantity: decimal3(u.quantity),
            unit: u.unit,
            quantityConsumed: u.consumedQuantity == null ? undefined : decimal3(u.consumedQuantity),
            unitPrice: u.unitPrice == null ? undefined : decimal2(u.unitPrice),
          })),
        })),
      })
      .pipe(
        map(normalizeOrder),
        catchError((error) => throwError(() => toApiError(error))),
      );
  }

  update(businessId: string, id: string, payload: Partial<ServiceOrder>): Observable<ServiceOrder> {
    return this.http
      .patch<ServiceOrder>(`${this.base}/businesses/${businessId}/service-orders/${id}`, {
        observations: payload.observations,
        operatorUserId: payload.operatorUserId,
        technicianUserId: payload.technicianUserId,
        mileage: payload.mileage,
        nextMaintenanceMileage: payload.nextMaintenanceMileage,
        nextMaintenanceDate: payload.nextMaintenanceDate,
        maintenanceRule: payload.maintenanceRule,
      })
      .pipe(
        map(normalizeOrder),
        catchError((error) => throwError(() => toApiError(error))),
      );
  }

  changeStatus(
    businessId: string,
    id: string,
    status: ServiceOrderStatus,
  ): Observable<ServiceOrder> {
    return this.http
      .post<ServiceOrder>(`${this.base}/businesses/${businessId}/service-orders/${id}/status`, {
        status,
      })
      .pipe(
        map(normalizeOrder),
        catchError((error) => throwError(() => toApiError(error))),
      );
  }

  complete(businessId: string, id: string): Observable<ServiceOrder> {
    return this.http
      .post<ServiceOrder>(`${this.base}/businesses/${businessId}/service-orders/${id}/complete`, {})
      .pipe(
        map(normalizeOrder),
        catchError((error) => throwError(() => toApiError(error))),
      );
  }

  listActivity(_businessId: string, _orderId: string): Observable<AuditLog[]> {
    return throwError(
      () => new Error('El historial de auditoría HTTP de órdenes aún no está disponible.'),
    );
  }

  listAuthorizations(_businessId: string, _orderId: string): Observable<ServiceAuthorization[]> {
    return throwError(
      () => new Error('Las autorizaciones de servicio aún no están en el API Nest.'),
    );
  }

  addItem(
    businessId: string,
    orderId: string,
    payload: AddServiceOrderItemPayload,
  ): Observable<ServiceOrder> {
    return this.http
      .post<ServiceOrder>(`${this.base}/businesses/${businessId}/service-orders/${orderId}/items`, {
        serviceTypeId: payload.serviceTypeId,
        productUsages: (payload.productUsages ?? []).map((u) => ({
          productId: u.productId,
          quantity: decimal3(u.quantity),
          unit: u.unit,
          unitPrice: u.unitPrice == null ? undefined : decimal2(u.unitPrice),
        })),
      })
      .pipe(
        map(normalizeOrder),
        catchError((error) => throwError(() => toApiError(error))),
      );
  }

  addProductUsage(
    businessId: string,
    orderId: string,
    itemId: string,
    usage: ServiceOrderProductUsage,
    _actor: OrderActor,
  ): Observable<ServiceOrder> {
    return this.http
      .post<ServiceOrder>(
        `${this.base}/businesses/${businessId}/service-orders/${orderId}/items/${itemId}/product-usages`,
        {
          productId: usage.productId,
          quantity: decimal3(usage.quantity),
          unit: usage.unit,
          unitPrice: usage.unitPrice == null ? undefined : decimal2(usage.unitPrice),
        },
      )
      .pipe(
        map(normalizeOrder),
        catchError((error) => throwError(() => toApiError(error))),
      );
  }

  updateProductUsage(
    businessId: string,
    orderId: string,
    itemId: string,
    productId: string,
    patch: Partial<ServiceOrderProductUsage>,
    _actor: OrderActor,
  ): Observable<ServiceOrder> {
    const body: {
      productId?: string;
      quantity?: string;
      unit?: string;
      unitPrice?: string;
    } = {};
    if (patch.productId) {
      body.productId = patch.productId;
    }
    if (patch.quantity != null) {
      body.quantity = decimal3(patch.quantity);
    } else if (patch.plannedQuantity != null) {
      body.quantity = decimal3(patch.plannedQuantity);
    }
    if (patch.unit) {
      body.unit = patch.unit;
    }
    if (patch.unitPrice != null) {
      body.unitPrice = decimal2(patch.unitPrice);
    }
    return this.http
      .patch<ServiceOrder>(
        `${this.base}/businesses/${businessId}/service-orders/${orderId}/items/${itemId}/product-usages/${productId}`,
        body,
      )
      .pipe(
        map(normalizeOrder),
        catchError((error) => throwError(() => toApiError(error))),
      );
  }

  removeProductUsage(
    businessId: string,
    orderId: string,
    itemId: string,
    productId: string,
    _actor: OrderActor,
  ): Observable<ServiceOrder> {
    return this.http
      .delete<ServiceOrder>(
        `${this.base}/businesses/${businessId}/service-orders/${orderId}/items/${itemId}/product-usages/${productId}`,
      )
      .pipe(
        map(normalizeOrder),
        catchError((error) => throwError(() => toApiError(error))),
      );
  }

  recordConsumption(
    _businessId: string,
    _orderId: string,
    _itemId: string,
    _productId: string,
    _consumedQuantity: number,
    _unusedQuantity: number,
    _actor: OrderActor,
  ): Observable<ServiceOrder> {
    return unsupported16();
  }

  recordItemResult(
    _businessId: string,
    _orderId: string,
    _itemId: string,
    _status: Extract<ServiceItemExecutionStatus, 'DONE' | 'NOT_PERFORMED'>,
    _actor: OrderActor,
  ): Observable<ServiceOrder> {
    return unsupported16();
  }

  requestAuthorization(
    _businessId: string,
    _orderId: string,
    _itemId: string,
    _actor: OrderActor,
    _note?: string,
  ): Observable<ServiceOrder> {
    return unsupported16();
  }

  decideAuthorization(
    _businessId: string,
    _orderId: string,
    _authorizationId: string,
    _decision: Extract<ServiceAuthorizationStatus, 'APPROVED' | 'REJECTED'>,
    _actor: OrderActor,
    _note?: string,
  ): Observable<ServiceOrder> {
    return unsupported16();
  }
}

function unsupported16(): Observable<ServiceOrder> {
  return throwError(
    () =>
      new Error(
        'Esta operación pertenece a la extensión comercial (contrato 16) y aún no tiene API Nest.',
      ),
  );
}

function normalizeOrder(order: ServiceOrder): ServiceOrder {
  return {
    ...order,
    closedAt: order.closedAt ?? null,
    items: (order.items ?? []).map((item) => ({
      ...item,
      productUsages: (item.productUsages ?? []).map((u) => ({
        ...u,
        quantity: Number(u.quantity),
        plannedQuantity: u.plannedQuantity ?? Number(u.quantity),
        consumedQuantity: u.consumedQuantity == null ? undefined : Number(u.consumedQuantity),
      })),
    })),
  };
}

function decimal3(value: number): string {
  return Number(value).toFixed(3);
}

function decimal2(value: number): string {
  return Number(value).toFixed(2);
}
