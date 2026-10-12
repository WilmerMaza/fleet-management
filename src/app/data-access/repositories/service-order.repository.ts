import { Observable } from 'rxjs';
import { ListQuery, Paginated, ServiceOrder, ServiceOrderStatus } from '../models';

export type CreateServiceOrderPayload = Omit<
  ServiceOrder,
  'id' | 'businessId' | 'orderNumber' | 'createdAt' | 'updatedAt' | 'closedAt'
>;

export abstract class ServiceOrderRepository {
  abstract list(businessId: string, query?: ListQuery & { status?: ServiceOrderStatus; vehicleId?: string }): Observable<Paginated<ServiceOrder>>;
  abstract getById(businessId: string, id: string): Observable<ServiceOrder>;
  abstract create(businessId: string, payload: CreateServiceOrderPayload): Observable<ServiceOrder>;
  abstract update(businessId: string, id: string, payload: Partial<ServiceOrder>): Observable<ServiceOrder>;
  abstract changeStatus(businessId: string, id: string, status: ServiceOrderStatus): Observable<ServiceOrder>;
  abstract complete(businessId: string, id: string): Observable<ServiceOrder>;
}
