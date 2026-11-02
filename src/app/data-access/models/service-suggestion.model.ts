/**
 * Sugerencias de producto por tipo de servicio y reglas por vehículo.
 *
 * La configuración vive en el catálogo. Una orden guarda su propia copia
 * (cantidad prevista y precio) y no se reescribe si esta configuración cambia.
 *
 * Relacionados: resolve-suggestions.ts, docs/api-contracts/16-service-suggestions.md.
 */
import { Auditable, EntityStatus } from './common.model';

/** Criterios opcionales. Los vacíos no restringen. */
export interface VehicleMatchProfile {
  brand?: string | null;
  /** Línea comercial del vehículo. En el alta se etiqueta "Línea". */
  line?: string | null;
  year?: number | null;
  /** Motorización. En el vehículo es `engineCapacity`. */
  engineCapacity?: string | null;
  /** Solo si el vehículo trae versión. Si la regla la exige y el vehículo no, no aplica. */
  version?: string | null;
}

export type SuggestionRuleEffect = 'ADJUST_QUANTITY' | 'SUBSTITUTE';

export interface ServiceProductSuggestion extends Auditable {
  id: string;
  businessId: string;
  serviceTypeId: string;
  productId: string;
  defaultQuantity: number;
  unit: string;
  status: EntityStatus;
}

export interface ServiceProductVehicleRule extends Auditable {
  id: string;
  businessId: string;
  suggestionId: string;
  serviceTypeId: string;
  brand?: string;
  line?: string;
  year?: number | null;
  engineCapacity?: string;
  version?: string;
  effect: SuggestionRuleEffect;
  quantity?: number;
  substituteProductId?: string;
  status: EntityStatus;
}

export type ResolvedSuggestionSource = 'GENERAL' | 'VEHICLE';

/** Recomendación ya resuelta. No reserva ni descuenta stock. */
export interface ResolvedServiceProduct {
  suggestionId: string;
  ruleId?: string;
  productId: string;
  productName: string;
  sku?: string;
  unit: string;
  quantity: number;
  unitPrice?: number;
  stock: number;
  source: ResolvedSuggestionSource;
  /** Criterios de la regla ganadora, para mostrarlos junto a la línea. */
  matchLabel?: string;
}
