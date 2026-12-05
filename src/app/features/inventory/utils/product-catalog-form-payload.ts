/**
 * Payloads de formularios de categorías y marcas de producto.
 *
 * Misma regla que el catálogo de servicios: nombre en mayúsculas con espacios
 * colapsados; código en mayúsculas sin espacios; opcionales vacíos → undefined.
 *
 * Relacionados: shared/forms/fleet-form-normalize.ts, formularios-fleet.mdc.
 */
import {
  normalizeOptionalText,
  normalizeUpperCode,
  normalizeUpperText,
} from '../../../shared/forms/fleet-form-normalize';

export interface ProductCategoryFormValue {
  readonly name: string;
  readonly code: string;
  readonly description: string;
}

export interface ProductCategoryFieldsPayload {
  readonly name: string;
  readonly code?: string;
  readonly description?: string;
}

export interface ProductBrandFormValue {
  readonly name: string;
  readonly description: string;
}

export interface ProductBrandFieldsPayload {
  readonly name: string;
  readonly description?: string;
}

export function buildProductCategoryFieldsPayload(
  value: ProductCategoryFormValue,
): ProductCategoryFieldsPayload {
  const code = normalizeOptionalText(value.code);
  return {
    name: normalizeUpperText(value.name),
    code: code ? normalizeUpperCode(code) : undefined,
    description: normalizeOptionalText(value.description),
  };
}

export function buildProductBrandFieldsPayload(
  value: ProductBrandFormValue,
): ProductBrandFieldsPayload {
  return {
    name: normalizeUpperText(value.name),
    description: normalizeOptionalText(value.description),
  };
}
