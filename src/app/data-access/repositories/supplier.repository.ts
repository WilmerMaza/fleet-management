import { Observable } from 'rxjs';
import {
  CreateSupplierPayload,
  ListSuppliersQuery,
  Supplier,
  UpdateSupplierPayload,
} from '../models/supplier.model';

export abstract class SupplierRepository {
  abstract list(businessId: string, query?: ListSuppliersQuery): Observable<Supplier[]>;
  abstract getById(businessId: string, id: string): Observable<Supplier>;
  abstract create(businessId: string, payload: CreateSupplierPayload): Observable<Supplier>;
  abstract update(
    businessId: string,
    id: string,
    payload: UpdateSupplierPayload,
  ): Observable<Supplier>;
  abstract setActive(businessId: string, id: string, isActive: boolean): Observable<Supplier>;
}
