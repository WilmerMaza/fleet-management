import { Observable } from 'rxjs';
import { MaintenanceSchedule } from '../models';

export abstract class MaintenanceRepository {
  abstract list(businessId: string, vehicleId?: string): Observable<MaintenanceSchedule[]>;
  abstract upsert(businessId: string, payload: Omit<MaintenanceSchedule, 'id' | 'businessId' | 'createdAt' | 'updatedAt'> & { id?: string }): Observable<MaintenanceSchedule>;
  abstract evaluate(businessId: string): Observable<MaintenanceSchedule[]>;
}
