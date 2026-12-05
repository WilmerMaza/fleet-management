/**
 * Repositorios para dominios sin API Nest aún.
 *
 * Listados vacíos (sin datos demo). Mutaciones fallan con mensaje explícito.
 * Sustituir por HttpRepository real cuando el backend exponga el contrato.
 */
import { Injectable } from '@angular/core';
import { Observable, of, throwError } from 'rxjs';
import {
  Attachment,
  AttachmentEntityType,
  BusinessCommercialProfile,
  MaintenanceSchedule,
  Paginated,
  ResolvedServiceProduct,
  Sale,
  SaleView,
  ServiceProductSuggestion,
  ServiceProductVehicleRule,
  VehicleMatchProfile,
} from '../models';
import { AttachmentRepository } from '../repositories/attachment.repository';
import { MaintenanceRepository } from '../repositories/maintenance.repository';
import {
  CancelSalePayload,
  CreateSalePayload,
  RegisterSalePaymentPayload,
  SaleActor,
  SaleLineInput,
  SaleListQuery,
  SaleRepository,
  UpdateSaleLinePayload,
} from '../repositories/sale.repository';
import {
  CreateSuggestionPayload,
  CreateSuggestionRulePayload,
  ServiceSuggestionRepository,
} from '../repositories/service-suggestion.repository';

const NOT_READY = (module: string) =>
  new Error(`${module} aún no está disponible en el API (sin capa mock).`);

function emptyPage<T>(pageSize = 25): Paginated<T> {
  return { items: [], total: 0, page: 1, pageSize };
}

@Injectable()
export class SaleUnavailableRepository extends SaleRepository {
  list(_businessId: string, _query: SaleListQuery, _actor: SaleActor): Observable<Paginated<Sale>> {
    return of(emptyPage<Sale>());
  }

  getById(_businessId: string, _id: string, _actor: SaleActor): Observable<SaleView> {
    return throwError(() => NOT_READY('Ventas'));
  }

  sellerProfile(
    _businessId: string,
    _actor: SaleActor,
  ): Observable<BusinessCommercialProfile | null> {
    return of(null);
  }

  createDraft(
    _businessId: string,
    _payload: CreateSalePayload,
    _actor: SaleActor,
  ): Observable<Sale> {
    return throwError(() => NOT_READY('Ventas'));
  }

  addLine(
    _businessId: string,
    _saleId: string,
    _line: SaleLineInput,
    _actor: SaleActor,
  ): Observable<Sale> {
    return throwError(() => NOT_READY('Ventas'));
  }

  updateLine(
    _businessId: string,
    _saleId: string,
    _lineId: string,
    _patch: UpdateSaleLinePayload,
    _actor: SaleActor,
  ): Observable<Sale> {
    return throwError(() => NOT_READY('Ventas'));
  }

  removeLine(
    _businessId: string,
    _saleId: string,
    _lineId: string,
    _actor: SaleActor,
  ): Observable<Sale> {
    return throwError(() => NOT_READY('Ventas'));
  }

  confirm(
    _businessId: string,
    _saleId: string,
    _actor: SaleActor,
    _operationId?: string,
  ): Observable<Sale> {
    return throwError(() => NOT_READY('Ventas'));
  }

  registerPayment(
    _businessId: string,
    _saleId: string,
    _payload: RegisterSalePaymentPayload,
    _actor: SaleActor,
  ): Observable<Sale> {
    return throwError(() => NOT_READY('Ventas'));
  }

  cancel(
    _businessId: string,
    _saleId: string,
    _payload: CancelSalePayload,
    _actor: SaleActor,
  ): Observable<Sale> {
    return throwError(() => NOT_READY('Ventas'));
  }
}

@Injectable()
export class MaintenanceUnavailableRepository extends MaintenanceRepository {
  list(_businessId: string, _vehicleId?: string): Observable<MaintenanceSchedule[]> {
    return of([]);
  }

  upsert(
    _businessId: string,
    _payload: Omit<MaintenanceSchedule, 'id' | 'businessId' | 'createdAt' | 'updatedAt'> & {
      id?: string;
    },
  ): Observable<MaintenanceSchedule> {
    return throwError(() => NOT_READY('Mantenimiento'));
  }

  evaluate(_businessId: string): Observable<MaintenanceSchedule[]> {
    return of([]);
  }
}

@Injectable()
export class AttachmentUnavailableRepository extends AttachmentRepository {
  list(
    _businessId: string,
    _entityType: AttachmentEntityType,
    _entityId: string,
  ): Observable<Attachment[]> {
    return of([]);
  }

  upload(
    _businessId: string,
    _payload: Omit<Attachment, 'id' | 'businessId' | 'uploadedAt' | 'url'> & { dataUrl?: string },
  ): Observable<Attachment> {
    return throwError(() => NOT_READY('Evidencias / adjuntos'));
  }

  remove(_businessId: string, _id: string): Observable<void> {
    return throwError(() => NOT_READY('Evidencias / adjuntos'));
  }
}

@Injectable()
export class ServiceSuggestionUnavailableRepository extends ServiceSuggestionRepository {
  list(_businessId: string, _serviceTypeId?: string): Observable<ServiceProductSuggestion[]> {
    return of([]);
  }

  listRules(_businessId: string, _suggestionId?: string): Observable<ServiceProductVehicleRule[]> {
    return of([]);
  }

  create(
    _businessId: string,
    _payload: CreateSuggestionPayload,
  ): Observable<ServiceProductSuggestion> {
    return throwError(() => NOT_READY('Sugerencias de producto'));
  }

  update(
    _businessId: string,
    _id: string,
    _payload: Partial<ServiceProductSuggestion>,
  ): Observable<ServiceProductSuggestion> {
    return throwError(() => NOT_READY('Sugerencias de producto'));
  }

  createRule(
    _businessId: string,
    _payload: CreateSuggestionRulePayload,
  ): Observable<ServiceProductVehicleRule> {
    return throwError(() => NOT_READY('Sugerencias de producto'));
  }

  updateRule(
    _businessId: string,
    _id: string,
    _payload: Partial<ServiceProductVehicleRule>,
  ): Observable<ServiceProductVehicleRule> {
    return throwError(() => NOT_READY('Sugerencias de producto'));
  }

  resolve(
    _businessId: string,
    _serviceTypeId: string,
    _vehicle: VehicleMatchProfile | null,
  ): Observable<ResolvedServiceProduct[]> {
    return of([]);
  }
}
