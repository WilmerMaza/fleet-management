/**
 * Mock del portal para pruebas unitarias (placa ABC123 + doc 1234567890).
 */
import { Injectable } from '@angular/core';
import { Observable, of, throwError } from 'rxjs';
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
import { PortalRepository } from '../repositories/portal.repository';

const DEMO_TOKEN = 'portal-mock-token';

const DEMO_VEHICLE: PortalVehicleView = {
  id: 'veh-abc123',
  businessId: 'biz-001',
  businessName: 'Taller KONTI',
  plate: 'ABC123',
  brand: 'Toyota',
  line: 'Corolla',
  model: 'Corolla',
  year: 2020,
  customerDisplayName: 'Juan P.',
  customerType: 'PERSON',
  lastMileage: {
    mileage: 82000,
    recordedAt: '2026-01-15T18:00:00.000Z',
    source: 'SERVICE_ORDER',
    sourceLabel: 'Servicio',
    relatedOrderNumber: 'OT-PORTAL-001',
    relatedServiceName: 'Cambio de aceite',
  },
};

const DEMO_SERVICES: PortalCompletedService[] = [
  {
    id: '77777777-7777-4777-8777-000000000001',
    orderNumber: 'OT-PORTAL-001',
    closedAt: '2026-01-15T18:00:00.000Z',
    mileage: 82000,
    status: 'COMPLETED',
    businessName: 'Taller KONTI',
    primaryServiceName: 'Cambio de aceite',
    items: [{ serviceTypeCode: 'CAMBIO_ACEITE', serviceTypeName: 'Cambio de aceite' }],
  },
];

const DEMO_DETAIL: PortalServiceDetail = {
  ...DEMO_SERVICES[0]!,
  plate: 'ABC123',
  products: [{ productName: 'Aceite sintético 5W-30', sku: 'ACE-5W30', quantity: 4, unit: 'L' }],
  observations: 'Revisar nivel de aceite en 1.000 km. Filtro en buen estado.',
  evidencesAvailable: false,
  evidences: [],
};

const DEMO_MILEAGE: PortalMileageRow[] = [
  {
    id: 'ml-1',
    mileage: 82000,
    recordedAt: '2026-01-15T18:00:00.000Z',
    source: 'SERVICE_ORDER',
    sourceLabel: 'Servicio',
    businessName: 'Taller KONTI',
    relatedOrderId: DEMO_SERVICES[0]!.id,
    relatedOrderNumber: 'OT-PORTAL-001',
    relatedServiceName: 'Cambio de aceite',
  },
];

const DEMO_MAINTENANCE: PortalMaintenanceRow[] = [
  {
    id: 'ms-1',
    serviceTypeCode: 'CAMBIO_ACEITE',
    serviceTypeName: 'Cambio de aceite',
    status: 'SCHEDULED',
    nextDueMileage: 92000,
    nextDueDate: null,
    everyKm: 10000,
    everyMonths: 6,
  },
];

@Injectable()
export class PortalMockRepository extends PortalRepository {
  createSession(plate: string, documentNumber: string): Observable<PortalSessionResponse> {
    const p = plate
      .trim()
      .toUpperCase()
      .replace(/[\s-]+/g, '');
    const d = documentNumber.trim().replace(/[^A-Za-z0-9]/g, '');
    if (p === 'ABC123' && d === '1234567890') {
      return of(this.session());
    }
    return throwError(() => new Error('No encontramos un vehículo con esos datos.'));
  }

  selectSession(
    plate: string,
    documentNumber: string,
    _businessId: string,
    _vehicleId: string,
  ): Observable<PortalSession> {
    return this.createSession(plate, documentNumber) as Observable<PortalSession>;
  }

  getVehicle(accessToken: string): Observable<PortalVehicleView> {
    if (accessToken !== DEMO_TOKEN) {
      return throwError(() => new Error('Sesión del portal no válida o expirada.'));
    }
    return of(DEMO_VEHICLE);
  }

  listServices(accessToken: string): Observable<PortalCompletedService[]> {
    if (accessToken !== DEMO_TOKEN) {
      return throwError(() => new Error('Sesión del portal no válida o expirada.'));
    }
    return of(DEMO_SERVICES);
  }

  getServiceDetail(accessToken: string, orderId: string): Observable<PortalServiceDetail> {
    if (accessToken !== DEMO_TOKEN) {
      return throwError(() => new Error('Sesión del portal no válida o expirada.'));
    }
    if (orderId !== DEMO_DETAIL.id) {
      return throwError(() => new Error('No encontramos ese servicio.'));
    }
    return of(DEMO_DETAIL);
  }

  listMileage(accessToken: string): Observable<PortalMileageRow[]> {
    if (accessToken !== DEMO_TOKEN) {
      return throwError(() => new Error('Sesión del portal no válida o expirada.'));
    }
    return of(DEMO_MILEAGE);
  }

  listMaintenance(accessToken: string): Observable<PortalMaintenanceRow[]> {
    if (accessToken !== DEMO_TOKEN) {
      return throwError(() => new Error('Sesión del portal no válida o expirada.'));
    }
    return of(DEMO_MAINTENANCE);
  }

  listDocuments(accessToken: string): Observable<PortalDocumentsResponse> {
    if (accessToken !== DEMO_TOKEN) {
      return throwError(() => new Error('Sesión del portal no válida o expirada.'));
    }
    return of({ available: false, data: [] });
  }

  private session(): PortalSession {
    return {
      accessToken: DEMO_TOKEN,
      expiresIn: 3600,
      vehicle: {
        id: DEMO_VEHICLE.id,
        businessId: DEMO_VEHICLE.businessId,
        businessName: DEMO_VEHICLE.businessName,
        plate: DEMO_VEHICLE.plate,
        brand: DEMO_VEHICLE.brand,
        line: DEMO_VEHICLE.line,
      },
    };
  }
}
