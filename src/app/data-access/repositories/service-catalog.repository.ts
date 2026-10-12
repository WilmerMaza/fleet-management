import { Observable } from 'rxjs';
import { ServiceType } from '../models';

export abstract class ServiceCatalogRepository {
  abstract list(businessId: string): Observable<ServiceType[]>;
  abstract create(businessId: string, payload: Omit<ServiceType, 'id' | 'businessId' | 'createdAt' | 'updatedAt'>): Observable<ServiceType>;
  abstract update(businessId: string, id: string, payload: Partial<ServiceType>): Observable<ServiceType>;
}
