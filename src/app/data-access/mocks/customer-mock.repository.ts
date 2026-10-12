import { Injectable } from '@angular/core';
import { delay, Observable, of, throwError } from 'rxjs';
import { CustomerRepository } from '../repositories/customer.repository';
import { Customer, ListQuery, Paginated, customerDisplayName } from '../models';
import { mockDb } from './mock-db';

@Injectable()
export class CustomerMockRepository extends CustomerRepository {
  list(
    businessId: string,
    query: ListQuery & { type?: Customer['type'] } = {},
  ): Observable<Paginated<Customer>> {
    let items = mockDb.customers.filter((c) => c.businessId === businessId);
    if (query.status) {
      items = items.filter((c) => c.status === query.status);
    }
    if (query.type) {
      items = items.filter((c) => c.type === query.type);
    }
    if (query.search) {
      const q = query.search.toLowerCase();
      items = items.filter((c) => {
        const name = customerDisplayName(c).toLowerCase();
        return (
          name.includes(q) ||
          (c.documentNumber ?? '').includes(q) ||
          (c.nit ?? '').includes(q) ||
          (c.email ?? '').toLowerCase().includes(q)
        );
      });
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

  getById(businessId: string, id: string): Observable<Customer> {
    const item = mockDb.customers.find((c) => c.businessId === businessId && c.id === id);
    return item ? of(item).pipe(delay(100)) : throwError(() => new Error('Cliente no encontrado'));
  }

  create(
    businessId: string,
    payload: Omit<Customer, 'id' | 'businessId' | 'createdAt' | 'updatedAt'>,
  ): Observable<Customer> {
    const stamp = mockDb.stamp();
    const customer: Customer = {
      ...payload,
      id: mockDb.id('cust'),
      businessId,
      createdAt: stamp,
      updatedAt: stamp,
    };
    mockDb.customers.unshift(customer);
    mockDb.auditLogs.unshift({
      id: mockDb.id('audit'),
      businessId,
      actorUserId: 'user-admin',
      action: 'CUSTOMER_CREATED',
      entityType: 'CUSTOMER',
      entityId: customer.id,
      createdAt: stamp,
    });
    return of(customer).pipe(delay(200));
  }

  update(businessId: string, id: string, payload: Partial<Customer>): Observable<Customer> {
    const idx = mockDb.customers.findIndex((c) => c.businessId === businessId && c.id === id);
    if (idx < 0) {
      return throwError(() => new Error('Cliente no encontrado'));
    }
    mockDb.customers[idx] = {
      ...mockDb.customers[idx],
      ...payload,
      id,
      businessId,
      updatedAt: mockDb.stamp(),
    };
    return of(mockDb.customers[idx]).pipe(delay(200));
  }
}
