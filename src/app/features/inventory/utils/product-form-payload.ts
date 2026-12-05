/**
 * Valores iniciales, comparación y payload del formulario de producto.
 *
 * El alta envía `status: 'ACTIVE'`. SKU en mayúsculas sin espacios; nombre en
 * mayúsculas con espacios colapsados; opcionales vacíos → `undefined`; unidad
 * canónica; stock/mínimo enteros ≥ 0; precio opcional ≥ 0 (front `price` → API
 * `salePrice`). Clasificación: `categoryId` = hoja; `brandId` opcional.
 *
 * Relacionados: components/product-form, shared/forms/fleet-form-normalize.ts.
 */
import { Product } from '../../../data-access/models';
import {
  matchCatalogOption,
  normalizeNonNegativeInt,
  normalizeOptionalMoney,
  normalizeOptionalText,
  normalizeUpperCode,
  normalizeUpperText,
} from '../../../shared/forms/fleet-form-normalize';
import { PRODUCT_FORM_DEFAULTS, PRODUCT_UNITS } from '../constants/product-form.constants';

export interface ProductFormValue {
  sku: string;
  name: string;
  description: string;
  unit: string;
  stock: number;
  minStock: number;
  /** Vacío en UI = sin precio. */
  price: number | null;
  /** Categoría raíz seleccionada (UI). */
  rootCategoryId: string | null;
  /** Subcategoría (UI); si hay, es la hoja enviada como categoryId. */
  subcategoryId: string | null;
  brandId: string | null;
}

export type ProductFieldsPayload = Pick<Product, 'sku' | 'name' | 'unit' | 'stock' | 'minStock'> &
  Partial<Pick<Product, 'description' | 'price' | 'categoryId' | 'brandId'>>;

export type ProductCreatePayload = Omit<Product, 'id' | 'businessId' | 'createdAt' | 'updatedAt'>;

/** Lo que emite el formulario al enviarse con datos válidos. */
export interface ProductFormSubmit {
  readonly fields: ProductFieldsPayload;
  readonly changed: boolean;
}

export function resolveLeafCategoryId(
  rootCategoryId: string | null,
  subcategoryId: string | null,
): string | null {
  return subcategoryId || rootCategoryId || null;
}

export function productFormInitialValue(product: Product | null): ProductFormValue {
  return {
    sku: product?.sku ?? '',
    name: product?.name ?? '',
    description: product?.description ?? '',
    unit: product?.unit ?? PRODUCT_FORM_DEFAULTS.unit,
    stock: product?.stock ?? PRODUCT_FORM_DEFAULTS.stock,
    minStock: product?.minStock ?? PRODUCT_FORM_DEFAULTS.minStock,
    price: product?.price ?? null,
    rootCategoryId: product?.rootCategoryId ?? null,
    subcategoryId: product?.subcategoryId ?? null,
    brandId: product?.brandId ?? null,
  };
}

export function buildProductFieldsPayload(value: ProductFormValue): ProductFieldsPayload {
  const unit = matchCatalogOption(value.unit, PRODUCT_UNITS) || PRODUCT_FORM_DEFAULTS.unit;
  const price = normalizeOptionalMoney(value.price);
  const categoryId = resolveLeafCategoryId(value.rootCategoryId, value.subcategoryId);
  return {
    sku: normalizeUpperCode(value.sku),
    name: normalizeUpperText(value.name),
    description: normalizeOptionalText(value.description),
    unit,
    stock: normalizeNonNegativeInt(value.stock),
    minStock: normalizeNonNegativeInt(value.minStock),
    categoryId,
    brandId: value.brandId || null,
    ...(price !== undefined ? { price } : {}),
  };
}

export function hasProductFormChanges(
  initial: ProductFormValue,
  current: ProductFormValue,
): boolean {
  const a = buildProductFieldsPayload(initial);
  const b = buildProductFieldsPayload(current);
  return (
    a.sku !== b.sku ||
    a.name !== b.name ||
    (a.description ?? '') !== (b.description ?? '') ||
    a.unit !== b.unit ||
    a.stock !== b.stock ||
    a.minStock !== b.minStock ||
    (a.price ?? null) !== (b.price ?? null) ||
    (a.categoryId ?? null) !== (b.categoryId ?? null) ||
    (a.brandId ?? null) !== (b.brandId ?? null)
  );
}

export function buildProductCreatePayload(fields: ProductFieldsPayload): ProductCreatePayload {
  return {
    ...fields,
    status: 'ACTIVE',
  };
}

/** PATCH: incluye `price` (null limpia salePrice en HTTP). */
export function buildProductUpdatePayload(
  fields: ProductFieldsPayload,
): Partial<Product> & { price: number | null } {
  return {
    sku: fields.sku,
    name: fields.name,
    description: fields.description ?? null,
    unit: fields.unit,
    minStock: fields.minStock,
    categoryId: fields.categoryId ?? null,
    brandId: fields.brandId ?? null,
    price: fields.price ?? null,
  } as Partial<Product> & { price: number | null };
}
