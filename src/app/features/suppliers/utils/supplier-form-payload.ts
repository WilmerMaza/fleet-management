/**
 * Valores iniciales, payload normalizado y detección de cambios del formulario de proveedores.
 */
import {
  CreateSupplierPayload,
  Supplier,
  UpdateSupplierPayload,
} from '../../../data-access/models';
import {
  normalizeEmail,
  normalizeOptionalText,
  normalizePhone,
  normalizeRequiredText,
  normalizeUpperCode,
} from '../../../shared/forms/fleet-form-normalize';
import { SUPPLIER_FORM_FIELDS, SupplierFormFieldName } from '../constants/supplier-form.constants';

export type SupplierFormValue = Record<SupplierFormFieldName, string>;

export function supplierFormInitialValue(supplier: Supplier | null): SupplierFormValue {
  return {
    name: supplier?.name ?? '',
    nit: supplier?.nit ?? '',
    contactName: supplier?.contactName ?? '',
    phone: supplier?.phone ?? '',
    email: supplier?.email ?? '',
    address: supplier?.address ?? '',
    notes: supplier?.notes ?? '',
  };
}

export function buildSupplierFieldsPayload(value: SupplierFormValue): CreateSupplierPayload {
  return {
    name: normalizeRequiredText(value.name),
    nit: normalizeUpperCode(value.nit) || undefined,
    contactName: normalizeOptionalText(value.contactName),
    phone: normalizePhone(value.phone) || undefined,
    email: normalizeEmail(value.email) || undefined,
    address: normalizeOptionalText(value.address),
    notes: normalizeOptionalText(value.notes),
  };
}

export function buildSupplierUpdatePayload(value: SupplierFormValue): UpdateSupplierPayload {
  const base = buildSupplierFieldsPayload(value);
  return {
    name: base.name,
    nit: base.nit ?? null,
    contactName: base.contactName ?? null,
    phone: base.phone ?? null,
    email: base.email ?? null,
    address: base.address ?? null,
    notes: base.notes ?? null,
  };
}

export function hasSupplierFormChanges(
  initial: SupplierFormValue,
  current: SupplierFormValue,
): boolean {
  const a = buildSupplierFieldsPayload(initial);
  const b = buildSupplierFieldsPayload(current);
  return SUPPLIER_FORM_FIELDS.some((key) => (a[key] ?? '') !== (b[key] ?? ''));
}
