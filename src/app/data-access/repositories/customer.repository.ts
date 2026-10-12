import { Observable } from 'rxjs';
import { Customer, ListQuery, Paginated } from '../models';

export abstract class CustomerRepository {
  abstract list(
    businessId: string,
    query?: ListQuery & { type?: Customer['type'] },
  ): Observable<Paginated<Customer>>;
  abstract getById(businessId: string, id: string): Observable<Customer>;
  abstract create(businessId: string, payload: Omit<Customer, 'id' | 'businessId' | 'createdAt' | 'updatedAt'>): Observable<Customer>;
  abstract update(businessId: string, id: string, payload: Partial<Customer>): Observable<Customer>;
}
