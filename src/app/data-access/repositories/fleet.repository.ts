import { Observable } from 'rxjs';
import { Fleet, FleetSummary, ListQuery, Paginated } from '../models';

export abstract class FleetRepository {
  abstract list(businessId: string, query?: ListQuery): Observable<Paginated<Fleet>>;
  abstract getById(businessId: string, id: string): Observable<Fleet>;
  abstract create(businessId: string, payload: Omit<Fleet, 'id' | 'businessId' | 'createdAt' | 'updatedAt'>): Observable<Fleet>;
  abstract update(businessId: string, id: string, payload: Partial<Fleet>): Observable<Fleet>;
  abstract assignVehicle(businessId: string, fleetId: string, vehicleId: string): Observable<void>;
  abstract unassignVehicle(businessId: string, fleetId: string, vehicleId: string): Observable<void>;
  abstract getSummary(businessId: string, fleetId: string): Observable<FleetSummary>;
}
