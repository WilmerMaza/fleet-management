/**
 * Repositorio mock de clientes.
 *
 * `list.search` usa `customerMatchesSearch` (razón social, nombre comercial,
 * nombres, contacto, documento, NIT, correo y teléfono). La firma del
 * repositorio no cambia.
 *
 * Relacionados: customer-search.ts, docs/api-contracts/02-customers.md.
 */
import { Injectable } from '@angular/core';
import { delay, Observable, of, throwError } from 'rxjs';
import { CustomerRepository } from '../repositories/customer.repository';
import { Customer, customerDisplayName, ListQuery, Paginated } from '../models';
import { customerMatchesSearch } from './customer-search';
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
      items = items.filter((c) => customerMatchesSearch(c, query.search!));
    }
    if (query.sortBy) {
      const dir = query.sortDir === 'desc' ? -1 : 1;
      items = [...items].sort((a, b) => compareCustomers(a, b, query.sortBy!) * dir);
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

function compareCustomers(a: Customer, b: Customer, sortBy: string): number {
  return sortValue(a, sortBy).localeCompare(sortValue(b, sortBy), 'es');
}

function sortValue(customer: Customer, sortBy: string): string {
  if (sortBy === 'name') {
    return customerDisplayName(customer);
  }
  if (sortBy === 'type') {
    return customer.type;
  }
  if (sortBy === 'document') {
    return customer.documentNumber || customer.nit || '';
  }
  if (sortBy === 'status') {
    return customer.status;
  }
  return '';
}
