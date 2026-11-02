/**
 * Elige las sugerencias aplicables a un vehículo.
 *
 * Una regla compatible más específica gana sobre una más general. Si ninguna
 * encaja, queda la sugerencia general. Un producto inactivo no se recomienda.
 * No modifica catálogo, órdenes ni stock.
 */
import { Product } from '../models/inventory.model';
import {
  ResolvedServiceProduct,
  ServiceProductSuggestion,
  ServiceProductVehicleRule,
  VehicleMatchProfile,
} from '../models/service-suggestion.model';

const CRITERIA = ['version', 'engineCapacity', 'year', 'line', 'brand'] as const;

type Criterion = (typeof CRITERIA)[number];

const WEIGHT: Record<Criterion, number> = {
  version: 16,
  engineCapacity: 8,
  year: 4,
  line: 2,
  brand: 1,
};

export function resolveServiceSuggestions(
  suggestions: readonly ServiceProductSuggestion[],
  rules: readonly ServiceProductVehicleRule[],
  products: readonly Product[],
  vehicle: VehicleMatchProfile | null,
): ResolvedServiceProduct[] {
  const resolved: ResolvedServiceProduct[] = [];
  for (const suggestion of suggestions) {
    if (suggestion.status !== 'ACTIVE') {
      continue;
    }
    const base = products.find((product) => product.id === suggestion.productId);
    const baseActive = base?.status === 'ACTIVE';
    const applicable = rules
      .filter(
        (rule) =>
          rule.status === 'ACTIVE' &&
          rule.suggestionId === suggestion.id &&
          vehicle != null &&
          ruleMatches(rule, vehicle),
      )
      .sort((a, b) => specificity(b) - specificity(a) || b.updatedAt.localeCompare(a.updatedAt));

    let chosen: ResolvedServiceProduct | null = null;
    for (const rule of applicable) {
      if (rule.effect === 'ADJUST_QUANTITY') {
        if (!base || !baseActive || rule.quantity == null || rule.quantity <= 0) {
          continue;
        }
        chosen = toResolved(suggestion, base, rule.quantity, 'VEHICLE', rule);
        break;
      }
      const substitute = products.find((product) => product.id === rule.substituteProductId);
      if (!substitute || substitute.status !== 'ACTIVE') {
        continue;
      }
      const quantity = rule.quantity ?? suggestion.defaultQuantity;
      if (quantity <= 0) {
        continue;
      }
      chosen = toResolved(suggestion, substitute, quantity, 'VEHICLE', rule);
      break;
    }

    if (!chosen && base && baseActive && suggestion.defaultQuantity > 0) {
      chosen = toResolved(suggestion, base, suggestion.defaultQuantity, 'GENERAL');
    }
    if (chosen) {
      resolved.push(chosen);
    }
  }
  return resolved;
}

function toResolved(
  suggestion: ServiceProductSuggestion,
  product: Product,
  quantity: number,
  source: ResolvedServiceProduct['source'],
  rule?: ServiceProductVehicleRule,
): ResolvedServiceProduct {
  return {
    suggestionId: suggestion.id,
    ruleId: rule?.id,
    productId: product.id,
    productName: product.name,
    sku: product.sku,
    unit:
      source === 'VEHICLE' && rule?.effect === 'SUBSTITUTE'
        ? product.unit
        : suggestion.unit || product.unit,
    quantity,
    unitPrice: product.price,
    stock: product.stock,
    source,
    matchLabel: rule ? matchLabel(rule) : undefined,
  };
}

function ruleMatches(rule: ServiceProductVehicleRule, vehicle: VehicleMatchProfile): boolean {
  let any = false;
  for (const key of CRITERIA) {
    if (!hasCriterion(rule, key)) {
      continue;
    }
    any = true;
    const expected = normalize(ruleValue(rule, key));
    const actual = normalize(vehicle[key]);
    if (actual == null || actual !== expected) {
      return false;
    }
  }
  return any;
}

function specificity(rule: ServiceProductVehicleRule): number {
  return CRITERIA.reduce((score, key) => score + (hasCriterion(rule, key) ? WEIGHT[key] : 0), 0);
}

function hasCriterion(rule: ServiceProductVehicleRule, key: Criterion): boolean {
  const value = ruleValue(rule, key);
  return value != null && String(value).trim() !== '';
}

function ruleValue(
  rule: ServiceProductVehicleRule,
  key: Criterion,
): string | number | null | undefined {
  return rule[key];
}

function normalize(value: string | number | null | undefined): string | null {
  if (value == null) {
    return null;
  }
  const text = String(value).trim().toLowerCase().replace(/\s+/g, ' ');
  return text === '' ? null : text;
}

function matchLabel(rule: ServiceProductVehicleRule): string {
  const parts = [rule.brand, rule.line, rule.year, rule.engineCapacity, rule.version].filter(
    (part) => part != null && String(part).trim() !== '',
  );
  return parts.join(' · ');
}
