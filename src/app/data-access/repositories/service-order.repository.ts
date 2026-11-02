/**
 * Contrato de órdenes de servicio. El listado pagina y filtra en el
 * repositorio (`search`, `status`, `vehicleId`, `sortBy`). `listActivity`
 * proyecta `audit_logs` de la orden (y adjuntos cuyo padre es la orden)
 * hasta que exista `GET .../audit-logs`.
 *
 * Relacionados: docs/api-contracts/06-service-orders.md, 07-audit.md.
 */
import { Observable } from 'rxjs';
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

export type CreateServiceOrderPayload = Omit<
  ServiceOrder,
  | 'id'
  | 'businessId'
  | 'orderNumber'
  | 'createdAt'
  | 'updatedAt'
  | 'closedAt'
  | 'vehiclePlate'
  | 'vehicleLabel'
  | 'customerName'
  | 'technicianName'
>;

export interface AddServiceOrderItemPayload {
  serviceTypeId: string;
  serviceTypeCode: string;
  serviceTypeName: string;
  productUsages: ServiceOrderProductUsage[];
  actorUserId: string;
  actorName?: string;
}

export interface OrderActor {
  actorUserId: string;
  actorName?: string;
}

export abstract class ServiceOrderRepository {
  abstract list(
    businessId: string,
    query?: ServiceOrderListQuery,
  ): Observable<Paginated<ServiceOrder>>;
  abstract getById(businessId: string, id: string): Observable<ServiceOrder>;
  abstract create(businessId: string, payload: CreateServiceOrderPayload): Observable<ServiceOrder>;
  abstract update(
    businessId: string,
    id: string,
    payload: Partial<ServiceOrder>,
  ): Observable<ServiceOrder>;
  abstract changeStatus(
    businessId: string,
    id: string,
    status: ServiceOrderStatus,
  ): Observable<ServiceOrder>;
  abstract complete(businessId: string, id: string): Observable<ServiceOrder>;
  abstract listActivity(businessId: string, orderId: string): Observable<AuditLog[]>;
  abstract listAuthorizations(
    businessId: string,
    orderId: string,
  ): Observable<ServiceAuthorization[]>;
  abstract addItem(
    businessId: string,
    orderId: string,
    payload: AddServiceOrderItemPayload,
  ): Observable<ServiceOrder>;
  abstract addProductUsage(
    businessId: string,
    orderId: string,
    itemId: string,
    usage: ServiceOrderProductUsage,
    actor: OrderActor,
  ): Observable<ServiceOrder>;
  abstract updateProductUsage(
    businessId: string,
    orderId: string,
    itemId: string,
    productId: string,
    patch: Partial<ServiceOrderProductUsage>,
    actor: OrderActor,
  ): Observable<ServiceOrder>;
  abstract removeProductUsage(
    businessId: string,
    orderId: string,
    itemId: string,
    productId: string,
    actor: OrderActor,
  ): Observable<ServiceOrder>;
  abstract recordConsumption(
    businessId: string,
    orderId: string,
    itemId: string,
    productId: string,
    consumedQuantity: number,
    unusedQuantity: number,
    actor: OrderActor,
  ): Observable<ServiceOrder>;
  abstract recordItemResult(
    businessId: string,
    orderId: string,
    itemId: string,
    status: Extract<ServiceItemExecutionStatus, 'DONE' | 'NOT_PERFORMED'>,
    actor: OrderActor,
  ): Observable<ServiceOrder>;
  abstract requestAuthorization(
    businessId: string,
    orderId: string,
    itemId: string,
    actor: OrderActor,
    note?: string,
  ): Observable<ServiceOrder>;
  abstract decideAuthorization(
    businessId: string,
    orderId: string,
    authorizationId: string,
    decision: Extract<ServiceAuthorizationStatus, 'APPROVED' | 'REJECTED'>,
    actor: OrderActor,
    note?: string,
  ): Observable<ServiceOrder>;
}
