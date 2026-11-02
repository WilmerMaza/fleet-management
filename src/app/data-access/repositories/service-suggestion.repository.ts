/**
 * Catálogo de productos sugeridos por tipo de servicio.
 *
 * `resolve` aplica las reglas del vehículo y no escribe inventario ni órdenes.
 * Un HttpRepository futuro puede resolver en el servidor con la misma firma.
 */
import { Observable } from 'rxjs';
import {
  ResolvedServiceProduct,
  ServiceProductSuggestion,
  ServiceProductVehicleRule,
  VehicleMatchProfile,
} from '../models';

export type CreateSuggestionPayload = Omit<
  ServiceProductSuggestion,
  'id' | 'businessId' | 'createdAt' | 'updatedAt'
>;

export type CreateSuggestionRulePayload = Omit<
  ServiceProductVehicleRule,
  'id' | 'businessId' | 'createdAt' | 'updatedAt'
>;

export abstract class ServiceSuggestionRepository {
  abstract list(businessId: string, serviceTypeId?: string): Observable<ServiceProductSuggestion[]>;
  abstract listRules(
    businessId: string,
    suggestionId?: string,
  ): Observable<ServiceProductVehicleRule[]>;
  abstract create(
    businessId: string,
    payload: CreateSuggestionPayload,
  ): Observable<ServiceProductSuggestion>;
  abstract update(
    businessId: string,
    id: string,
    payload: Partial<ServiceProductSuggestion>,
  ): Observable<ServiceProductSuggestion>;
  abstract createRule(
    businessId: string,
    payload: CreateSuggestionRulePayload,
  ): Observable<ServiceProductVehicleRule>;
  abstract updateRule(
    businessId: string,
    id: string,
    payload: Partial<ServiceProductVehicleRule>,
  ): Observable<ServiceProductVehicleRule>;
  abstract resolve(
    businessId: string,
    serviceTypeId: string,
    vehicle: VehicleMatchProfile | null,
  ): Observable<ResolvedServiceProduct[]>;
}
