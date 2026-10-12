import { Observable } from 'rxjs';
import { ListQuery, Paginated, Vehicle, VehicleLifeHistory, VehicleMileageLog } from '../models';

export abstract class VehicleRepository {
  abstract list(businessId: string, query?: ListQuery & { plate?: string; customerId?: string }): Observable<Paginated<Vehicle>>;
  abstract getById(businessId: string, id: string): Observable<Vehicle>;
  abstract create(businessId: string, payload: Omit<Vehicle, 'id' | 'businessId' | 'createdAt' | 'updatedAt'>): Observable<Vehicle>;
  abstract update(businessId: string, id: string, payload: Partial<Vehicle>): Observable<Vehicle>;
  abstract getLifeHistory(businessId: string, id: string): Observable<VehicleLifeHistory>;
  abstract listMileageLogs(businessId: string, vehicleId: string): Observable<VehicleMileageLog[]>;
}
