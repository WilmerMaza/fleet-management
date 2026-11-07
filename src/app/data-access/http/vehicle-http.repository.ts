/**
 * Vehículos contra el API Nest. La hoja de vida MVP trae km; órdenes llegan después.
 */
import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, map, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { toApiError } from '../../core/http/api-error';
import {
  Paginated,
  Vehicle,
  VehicleLifeHistory,
  VehicleListQuery,
  VehicleMileageLog,
} from '../models';
import { VehicleRepository } from '../repositories/vehicle.repository';

interface PageDto<T> {
  data: T[];
  meta: { page: number; pageSize: number; total: number };
}

@Injectable()
export class VehicleHttpRepository extends VehicleRepository {
  private readonly http = inject(HttpClient);
  private readonly base = environment.apiBaseUrl;

  list(businessId: string, query: VehicleListQuery = {}): Observable<Paginated<Vehicle>> {
    let params = new HttpParams();
    if (query.search) {
      params = params.set('search', query.search);
    }
    if (query.plate) {
      params = params.set('plate', query.plate);
    }
    if (query.customerId) {
      params = params.set('customerId', query.customerId);
    }
    if (query.fleetId) {
      params = params.set('fleetId', query.fleetId);
    }
    if (query.status) {
      params = params.set('status', query.status);
    }
    if (query.page) {
      params = params.set('page', String(query.page));
    }
    if (query.pageSize) {
      params = params.set('pageSize', String(query.pageSize));
    }
    return this.http
      .get<PageDto<Vehicle>>(`${this.base}/businesses/${businessId}/vehicles`, { params })
      .pipe(
        map((page) => ({
          items: page.data.map(normalizeVehicle),
          total: page.meta.total,
          page: page.meta.page,
          pageSize: page.meta.pageSize,
        })),
        catchError((error) => throwError(() => toApiError(error))),
      );
  }

  getById(businessId: string, id: string): Observable<Vehicle> {
    return this.http.get<Vehicle>(`${this.base}/businesses/${businessId}/vehicles/${id}`).pipe(
      map(normalizeVehicle),
      catchError((error) => throwError(() => toApiError(error))),
    );
  }

  create(
    businessId: string,
    payload: Omit<Vehicle, 'id' | 'businessId' | 'createdAt' | 'updatedAt'>,
  ): Observable<Vehicle> {
    return this.http
      .post<Vehicle>(`${this.base}/businesses/${businessId}/vehicles`, toVehicleBody(payload))
      .pipe(
        map(normalizeVehicle),
        catchError((error) => throwError(() => toApiError(error))),
      );
  }

  update(businessId: string, id: string, payload: Partial<Vehicle>): Observable<Vehicle> {
    return this.http
      .patch<Vehicle>(
        `${this.base}/businesses/${businessId}/vehicles/${id}`,
        toVehicleBody(payload),
      )
      .pipe(
        map(normalizeVehicle),
        catchError((error) => throwError(() => toApiError(error))),
      );
  }

  getLifeHistory(businessId: string, id: string): Observable<VehicleLifeHistory> {
    return this.http
      .get<VehicleLifeHistory>(`${this.base}/businesses/${businessId}/vehicles/${id}/life-history`)
      .pipe(
        map((row) => ({ ...row, vehicle: normalizeVehicle(row.vehicle) })),
        catchError((error) => throwError(() => toApiError(error))),
      );
  }

  listMileageLogs(businessId: string, vehicleId: string): Observable<VehicleMileageLog[]> {
    return this.http
      .get<VehicleMileageLog[]>(
        `${this.base}/businesses/${businessId}/vehicles/${vehicleId}/mileage-logs`,
      )
      .pipe(catchError((error) => throwError(() => toApiError(error))));
  }
}

function toVehicleBody(payload: Partial<Vehicle>): Record<string, unknown> {
  const body: Record<string, unknown> = {};
  const keys: (keyof Vehicle)[] = [
    'customerId',
    'plate',
    'vin',
    'brand',
    'line',
    'model',
    'year',
    'vehicleType',
    'color',
    'fuelType',
    'engineCapacity',
    'version',
    'currentMileage',
    'status',
    'fleetId',
  ];
  for (const key of keys) {
    if (key in payload) {
      const value = payload[key];
      body[key] = value === undefined || value === '' ? null : value;
    }
  }
  return body;
}

function normalizeVehicle(row: Vehicle): Vehicle {
  return {
    ...row,
    fleetId: row.fleetId ?? null,
    vin: row.vin ?? undefined,
    model: row.model ?? undefined,
    year: row.year ?? undefined,
    vehicleType: row.vehicleType ?? undefined,
    color: row.color ?? undefined,
    fuelType: row.fuelType ?? undefined,
    engineCapacity: row.engineCapacity ?? undefined,
    version: row.version ?? undefined,
  };
}
