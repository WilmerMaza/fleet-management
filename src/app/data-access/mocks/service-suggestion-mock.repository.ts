/**
 * Mock del catálogo de sugerencias. Persiste en `MockDb` y no toca órdenes.
 *
 * Relacionados: resolve-suggestions.ts, service-suggestion.repository.ts.
 */
import { Injectable } from '@angular/core';
import { delay, Observable, of, throwError } from 'rxjs';
import {
  ResolvedServiceProduct,
  ServiceProductSuggestion,
  ServiceProductVehicleRule,
  VehicleMatchProfile,
} from '../models';
import {
  CreateSuggestionPayload,
  CreateSuggestionRulePayload,
  ServiceSuggestionRepository,
} from '../repositories/service-suggestion.repository';
import { resolveServiceSuggestions } from '../suggestions/resolve-suggestions';
import { mockDb } from './mock-db';

@Injectable()
export class ServiceSuggestionMockRepository extends ServiceSuggestionRepository {
  list(businessId: string, serviceTypeId?: string): Observable<ServiceProductSuggestion[]> {
    const items = mockDb.serviceSuggestions.filter(
      (item) =>
        item.businessId === businessId && (!serviceTypeId || item.serviceTypeId === serviceTypeId),
    );
    return of(items).pipe(delay(80));
  }

  listRules(businessId: string, suggestionId?: string): Observable<ServiceProductVehicleRule[]> {
    const items = mockDb.serviceProductRules.filter(
      (rule) =>
        rule.businessId === businessId && (!suggestionId || rule.suggestionId === suggestionId),
    );
    return of(items).pipe(delay(80));
  }

  create(
    businessId: string,
    payload: CreateSuggestionPayload,
  ): Observable<ServiceProductSuggestion> {
    try {
      assertSuggestion(businessId, payload);
    } catch (error) {
      return throwError(() => error);
    }
    const stamp = mockDb.stamp();
    const created: ServiceProductSuggestion = {
      ...payload,
      id: mockDb.id('sug'),
      businessId,
      unit: payload.unit.trim(),
      defaultQuantity: payload.defaultQuantity,
      createdAt: stamp,
      updatedAt: stamp,
    };
    mockDb.serviceSuggestions.unshift(created);
    mockDb.writeAudit({
      businessId,
      actorUserId: 'user-admin',
      action: 'SUGGESTION_CHANGED',
      entityType: 'SERVICE_TYPE',
      entityId: created.serviceTypeId,
      metadata: { productId: created.productId, toStatus: created.status },
    });
    return of(created).pipe(delay(120));
  }

  update(
    businessId: string,
    id: string,
    payload: Partial<ServiceProductSuggestion>,
  ): Observable<ServiceProductSuggestion> {
    const idx = mockDb.serviceSuggestions.findIndex(
      (item) => item.businessId === businessId && item.id === id,
    );
    if (idx < 0) {
      return throwError(() => new Error('Sugerencia no encontrada'));
    }
    const next = { ...mockDb.serviceSuggestions[idx], ...payload, id, businessId };
    try {
      assertSuggestion(businessId, next, id);
    } catch (error) {
      return throwError(() => error);
    }
    next.updatedAt = mockDb.stamp();
    mockDb.serviceSuggestions[idx] = next;
    mockDb.writeAudit({
      businessId,
      actorUserId: 'user-admin',
      action: 'SUGGESTION_CHANGED',
      entityType: 'SERVICE_TYPE',
      entityId: next.serviceTypeId,
      metadata: { productId: next.productId, toStatus: next.status },
    });
    return of(next).pipe(delay(120));
  }

  createRule(
    businessId: string,
    payload: CreateSuggestionRulePayload,
  ): Observable<ServiceProductVehicleRule> {
    try {
      assertRule(businessId, payload);
    } catch (error) {
      return throwError(() => error);
    }
    const stamp = mockDb.stamp();
    const created: ServiceProductVehicleRule = {
      ...payload,
      id: mockDb.id('rule'),
      businessId,
      createdAt: stamp,
      updatedAt: stamp,
    };
    mockDb.serviceProductRules.unshift(created);
    return of(created).pipe(delay(120));
  }

  updateRule(
    businessId: string,
    id: string,
    payload: Partial<ServiceProductVehicleRule>,
  ): Observable<ServiceProductVehicleRule> {
    const idx = mockDb.serviceProductRules.findIndex(
      (rule) => rule.businessId === businessId && rule.id === id,
    );
    if (idx < 0) {
      return throwError(() => new Error('Regla no encontrada'));
    }
    const next = {
      ...mockDb.serviceProductRules[idx],
      ...payload,
      id,
      businessId,
      updatedAt: mockDb.stamp(),
    };
    try {
      assertRule(businessId, next, id);
    } catch (error) {
      return throwError(() => error);
    }
    mockDb.serviceProductRules[idx] = next;
    return of(next).pipe(delay(120));
  }

  resolve(
    businessId: string,
    serviceTypeId: string,
    vehicle: VehicleMatchProfile | null,
  ): Observable<ResolvedServiceProduct[]> {
    const suggestions = mockDb.serviceSuggestions.filter(
      (item) => item.businessId === businessId && item.serviceTypeId === serviceTypeId,
    );
    const ids = new Set(suggestions.map((item) => item.id));
    const rules = mockDb.serviceProductRules.filter(
      (rule) => rule.businessId === businessId && ids.has(rule.suggestionId),
    );
    const products = mockDb.products.filter((product) => product.businessId === businessId);
    return of(resolveServiceSuggestions(suggestions, rules, products, vehicle)).pipe(delay(60));
  }
}

function assertSuggestion(
  businessId: string,
  payload: CreateSuggestionPayload,
  ignoreId?: string,
): void {
  if (!payload.serviceTypeId || !payload.productId) {
    throw new Error('El servicio y el producto son obligatorios');
  }
  if (!Number.isFinite(payload.defaultQuantity) || payload.defaultQuantity <= 0) {
    throw new Error('La cantidad sugerida debe ser mayor que cero');
  }
  if (!payload.unit?.trim()) {
    throw new Error('La unidad es obligatoria');
  }
  const product = mockDb.products.find(
    (item) => item.businessId === businessId && item.id === payload.productId,
  );
  if (!product) {
    throw new Error('Producto no encontrado');
  }
  if (product.status !== 'ACTIVE') {
    throw new Error('No se puede sugerir un producto inactivo');
  }
  if (payload.status !== 'ACTIVE') {
    return;
  }
  const duplicate = mockDb.serviceSuggestions.some(
    (item) =>
      item.id !== ignoreId &&
      item.businessId === businessId &&
      item.serviceTypeId === payload.serviceTypeId &&
      item.productId === payload.productId &&
      item.status === 'ACTIVE',
  );
  if (duplicate) {
    throw new Error('Ese producto ya está sugerido para este servicio');
  }
}

function assertRule(
  businessId: string,
  payload: CreateSuggestionRulePayload,
  ignoreId?: string,
): void {
  const suggestion = mockDb.serviceSuggestions.find(
    (item) => item.businessId === businessId && item.id === payload.suggestionId,
  );
  if (!suggestion) {
    throw new Error('Sugerencia no encontrada');
  }
  const criteria = [
    payload.brand,
    payload.line,
    payload.year,
    payload.engineCapacity,
    payload.version,
  ].some((value) => value != null && String(value).trim() !== '');
  if (!criteria) {
    throw new Error('Indica al menos un criterio del vehículo');
  }
  if (payload.effect === 'ADJUST_QUANTITY' && (payload.quantity == null || payload.quantity <= 0)) {
    throw new Error('Indica la cantidad de la regla');
  }
  if (payload.effect === 'SUBSTITUTE') {
    const substitute = mockDb.products.find(
      (item) => item.businessId === businessId && item.id === payload.substituteProductId,
    );
    if (!substitute || substitute.status !== 'ACTIVE') {
      throw new Error('El producto sustituto debe estar activo');
    }
  }
  if (payload.status !== 'ACTIVE') {
    return;
  }
  const key = criteriaKey(payload);
  const duplicate = mockDb.serviceProductRules.some(
    (rule) =>
      rule.id !== ignoreId &&
      rule.businessId === businessId &&
      rule.suggestionId === payload.suggestionId &&
      rule.status === 'ACTIVE' &&
      criteriaKey(rule) === key,
  );
  if (duplicate) {
    throw new Error('Ya existe una regla activa con esos criterios');
  }
}

function criteriaKey(
  rule: Pick<ServiceProductVehicleRule, 'brand' | 'line' | 'year' | 'engineCapacity' | 'version'>,
): string {
  const norm = (value: string | number | null | undefined) =>
    value == null ? '' : String(value).trim().toLowerCase().replace(/\s+/g, ' ');
  return [
    norm(rule.brand),
    norm(rule.line),
    norm(rule.year),
    norm(rule.engineCapacity),
    norm(rule.version),
  ].join('|');
}
