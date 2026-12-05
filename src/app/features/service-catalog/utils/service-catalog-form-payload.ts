/**
 * Valores iniciales, comparación y payloads del formulario de tipo de servicio.
 *
 * Precio comercial = `price` (API `salePrice`); opcional; vacío → undefined/null.
 */
import { ServiceType } from '../../../data-access/models';
import {
  normalizeOptionalMoney,
  normalizeOptionalText,
  normalizeUpperCode,
  normalizeUpperText,
} from '../../../shared/forms/fleet-form-normalize';
import { SERVICE_CATALOG_FORM_DEFAULTS } from '../constants/service-catalog-form.constants';

export interface ServiceCatalogFormValue {
  code: string;
  name: string;
  category: string;
  description: string;
  price: number | null;
  status: 'ACTIVE' | 'INACTIVE';
}

export type ServiceCatalogCreatePayload = Omit<
  ServiceType,
  'id' | 'businessId' | 'createdAt' | 'updatedAt'
>;

/** PATCH del contrato 05: no incluye `code` (inmutable tras el alta). */
export interface ServiceCatalogUpdatePayload {
  name: string;
  category?: string;
  description?: string;
  price: number | null;
  status: ServiceType['status'];
}

export function serviceCatalogFormInitialValue(
  seed: Partial<ServiceCatalogFormValue> = {},
): ServiceCatalogFormValue {
  return {
    code: seed.code ?? SERVICE_CATALOG_FORM_DEFAULTS.code,
    name: seed.name ?? SERVICE_CATALOG_FORM_DEFAULTS.name,
    category: seed.category ?? SERVICE_CATALOG_FORM_DEFAULTS.category,
    description: seed.description ?? SERVICE_CATALOG_FORM_DEFAULTS.description,
    price: seed.price ?? SERVICE_CATALOG_FORM_DEFAULTS.price,
    status: seed.status ?? SERVICE_CATALOG_FORM_DEFAULTS.status,
  };
}

export function serviceCatalogFormValueFromType(item: ServiceType): ServiceCatalogFormValue {
  return serviceCatalogFormInitialValue({
    code: item.code,
    name: item.name,
    category: item.category ?? '',
    description: item.description ?? '',
    price: item.price ?? null,
    status: item.status,
  });
}

export function buildServiceCatalogFieldsPayload(
  value: ServiceCatalogFormValue,
): ServiceCatalogCreatePayload {
  const category = normalizeOptionalText(value.category);
  const price = normalizeOptionalMoney(value.price);
  return {
    code: normalizeUpperCode(value.code),
    name: normalizeUpperText(value.name),
    category: category ? normalizeUpperText(category) : undefined,
    description: normalizeOptionalText(value.description),
    ...(price !== undefined ? { price } : {}),
    status: value.status,
  };
}

export function buildServiceCatalogUpdatePayload(
  value: ServiceCatalogFormValue,
): ServiceCatalogUpdatePayload {
  const category = normalizeOptionalText(value.category);
  return {
    name: normalizeUpperText(value.name),
    category: category ? normalizeUpperText(category) : undefined,
    description: normalizeOptionalText(value.description),
    price: normalizeOptionalMoney(value.price) ?? null,
    status: value.status,
  };
}

export function hasServiceCatalogFormChanges(
  current: ServiceCatalogFormValue,
  opened: ServiceCatalogFormValue,
): boolean {
  const a = buildServiceCatalogFieldsPayload(current);
  const b = buildServiceCatalogFieldsPayload(opened);
  return (
    a.code !== b.code ||
    a.name !== b.name ||
    (a.category ?? '') !== (b.category ?? '') ||
    (a.description ?? '') !== (b.description ?? '') ||
    (a.price ?? null) !== (b.price ?? null) ||
    a.status !== b.status
  );
}
