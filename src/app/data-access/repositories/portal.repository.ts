/**
 * Contrato del portal cliente (session + lecturas me/*).
 */
import { Observable } from 'rxjs';
import {
  PortalCompletedService,
  PortalDocumentsResponse,
  PortalMaintenanceRow,
  PortalMileageRow,
  PortalServiceDetail,
  PortalSession,
  PortalSessionResponse,
  PortalVehicleView,
} from '../models/portal.model';

export abstract class PortalRepository {
  abstract createSession(plate: string, documentNumber: string): Observable<PortalSessionResponse>;

  abstract selectSession(
    plate: string,
    documentNumber: string,
    businessId: string,
    vehicleId: string,
  ): Observable<PortalSession>;

  abstract getVehicle(accessToken: string): Observable<PortalVehicleView>;

  abstract listServices(accessToken: string): Observable<PortalCompletedService[]>;

  abstract getServiceDetail(accessToken: string, orderId: string): Observable<PortalServiceDetail>;

  abstract listMileage(accessToken: string): Observable<PortalMileageRow[]>;

  abstract listMaintenance(accessToken: string): Observable<PortalMaintenanceRow[]>;

  abstract listDocuments(accessToken: string): Observable<PortalDocumentsResponse>;
}
