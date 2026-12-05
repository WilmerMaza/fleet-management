/**
 * Validadores, valores iniciales y armado del payload del formulario de clientes.
 *
 * Los obligatorios se validan sobre el valor recortado (un campo con solo
 * espacios cuenta como vacío). El correo es opcional y, si tiene texto, debe
 * tener formato válido (DC-8). El payload solo incluye los campos del tipo
 * elegido más los compartidos, normalizados; vacío → `undefined`.
 *
 * Contrato PATCH pendiente (AU-F6 / DX-6): con un backend HTTP, `undefined`
 * se omite al serializar y vaciar un campo opcional en la edición no lo
 * borraría. No se cambia a `null` ni a `""` hasta que backend confirme la
 * semántica de vaciado.
 *
 * `hasCustomerFormChanges` compara valores recortados: escribir y borrar, o
 * añadir solo espacios, no cuenta como cambio real (guard de salida y "Guardar
 * cambios" sin petición).
 */
import { AbstractControl, ValidationErrors, Validators } from '@angular/forms';
import { Customer, CustomerType } from '../../../data-access/models';
import { matchPersonDocumentType } from '../../../shared/forms/document-types';
import {
  normalizeEmail,
  normalizeOptionalText,
  normalizePhone,
  normalizeUpperCode,
} from '../../../shared/forms/fleet-form-normalize';
import {
  CUSTOMER_DEFAULT_DOCUMENT_TYPE,
  CUSTOMER_FORM_FIELDS,
  CustomerFormFieldName,
} from '../constants/customer-form.constants';

export type CustomerFormValue = Record<CustomerFormFieldName, string>;

export type CustomerFormRawValue = CustomerFormValue & { type: CustomerType };

export type CustomerFieldsPayload = Partial<Pick<Customer, CustomerFormFieldName>>;

/** Lo que emite el formulario al enviarse con datos válidos. */
export interface CustomerFormSubmit {
  readonly type: CustomerType;
  readonly fields: CustomerFieldsPayload;
  /** `false` si los valores (recortados) coinciden con los iniciales. */
  readonly changed: boolean;
}

export function trimmedRequired(control: AbstractControl): ValidationErrors | null {
  return String(control.value ?? '').trim() ? null : { required: true };
}

export function optionalEmail(control: AbstractControl): ValidationErrors | null {
  const value = String(control.value ?? '').trim();
  return value ? Validators.email({ value } as AbstractControl) : null;
}

/** Valores iniciales del formulario: los del cliente en edición o los por defecto del alta. */
export function customerFormInitialValue(customer: Customer | null): CustomerFormRawValue {
  return {
    type: customer?.type ?? 'PERSON',
    firstName: customer?.firstName ?? '',
    lastName: customer?.lastName ?? '',
    documentType: matchPersonDocumentType(customer?.documentType ?? CUSTOMER_DEFAULT_DOCUMENT_TYPE),
    documentNumber: customer?.documentNumber ?? '',
    legalName: customer?.legalName ?? '',
    tradeName: customer?.tradeName ?? '',
    nit: customer?.nit ?? '',
    contactName: customer?.contactName ?? '',
    phone: customer?.phone ?? '',
    email: customer?.email ?? '',
    address: customer?.address ?? '',
  };
}

export function hasCustomerFormChanges(
  initial: CustomerFormRawValue,
  current: CustomerFormRawValue,
): boolean {
  return (Object.keys(initial) as (keyof CustomerFormRawValue)[]).some(
    (key) => String(initial[key] ?? '').trim() !== String(current[key] ?? '').trim(),
  );
}

export function buildCustomerFieldsPayload(
  type: CustomerType,
  value: CustomerFormValue,
): CustomerFieldsPayload {
  const payload: CustomerFieldsPayload = {};
  for (const field of CUSTOMER_FORM_FIELDS[type]) {
    const raw = value[field.name] ?? '';
    switch (field.name) {
      case 'email':
        payload.email = normalizeOptionalText(raw) ? normalizeEmail(raw) : undefined;
        break;
      case 'phone': {
        const phone = normalizePhone(raw);
        payload.phone = phone || undefined;
        break;
      }
      case 'documentType':
        payload.documentType = matchPersonDocumentType(raw);
        break;
      case 'documentNumber':
      case 'nit': {
        const code = normalizeUpperCode(raw);
        payload[field.name] = code || undefined;
        break;
      }
      default:
        payload[field.name] = normalizeOptionalText(raw);
        break;
    }
  }
  return payload;
}
