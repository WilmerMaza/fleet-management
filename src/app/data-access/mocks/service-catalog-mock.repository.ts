import { Injectable } from '@angular/core';
import { delay, Observable, of, throwError } from 'rxjs';
import { ServiceCatalogRepository } from '../repositories/service-catalog.repository';
import { ServiceType } from '../models';
import { mockDb } from './mock-db';

@Injectable()
export class ServiceCatalogMockRepository extends ServiceCatalogRepository {
  list(businessId: string): Observable<ServiceType[]> {
    return of(mockDb.serviceTypes.filter((s) => s.businessId === businessId)).pipe(delay(120));
  }

  create(
    businessId: string,
    payload: Omit<ServiceType, 'id' | 'businessId' | 'createdAt' | 'updatedAt'>,
  ): Observable<ServiceType> {
    const stamp = mockDb.stamp();
    const item: ServiceType = {
      ...payload,
      id: mockDb.id('st'),
      businessId,
      code: payload.code.toUpperCase(),
      createdAt: stamp,
      updatedAt: stamp,
    };
    mockDb.serviceTypes.unshift(item);
    return of(item).pipe(delay(150));
  }

  update(businessId: string, id: string, payload: Partial<ServiceType>): Observable<ServiceType> {
    const idx = mockDb.serviceTypes.findIndex((s) => s.businessId === businessId && s.id === id);
    if (idx < 0) {
      return throwError(() => new Error('Tipo de servicio no encontrado'));
    }
    mockDb.serviceTypes[idx] = {
      ...mockDb.serviceTypes[idx],
      ...payload,
      id,
      businessId,
      updatedAt: mockDb.stamp(),
    };
    return of(mockDb.serviceTypes[idx]).pipe(delay(150));
  }
}
