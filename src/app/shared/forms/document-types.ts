/**
 * Catálogo centralizado de tipos de documento (Colombia / KONTI).
 *
 * Persona: identidad natural. Empresa: solo NIT.
 * Los formularios deben restringirse a estos valores (sin texto libre).
 *
 * Relacionados: customer-form, fleet-form-normalize (`normalizeUpperCode`).
 */

export type PersonDocumentTypeCode = 'CC' | 'TI' | 'RC' | 'CE' | 'PA' | 'PPT' | 'PEP';
export type CompanyDocumentTypeCode = 'NIT';
export type DocumentTypeCode = PersonDocumentTypeCode | CompanyDocumentTypeCode;

export interface DocumentTypeOption {
  readonly value: DocumentTypeCode;
  readonly label: string;
}

/** Tipos de documento para persona natural. */
export const PERSON_DOCUMENT_TYPES: readonly DocumentTypeOption[] = [
  { value: 'CC', label: 'CC — Cédula de ciudadanía' },
  { value: 'TI', label: 'TI — Tarjeta de identidad' },
  { value: 'RC', label: 'RC — Registro civil' },
  { value: 'CE', label: 'CE — Cédula de extranjería' },
  { value: 'PA', label: 'PA — Pasaporte' },
  { value: 'PPT', label: 'PPT — Permiso por protección temporal' },
  { value: 'PEP', label: 'PEP — Permiso especial de permanencia' },
] as const;

/** Tipo de documento para empresa (persona jurídica). */
export const COMPANY_DOCUMENT_TYPES: readonly DocumentTypeOption[] = [
  { value: 'NIT', label: 'NIT — Número de identificación tributaria' },
] as const;

export const DEFAULT_PERSON_DOCUMENT_TYPE: PersonDocumentTypeCode = 'CC';
export const DEFAULT_COMPANY_DOCUMENT_TYPE: CompanyDocumentTypeCode = 'NIT';

const PERSON_CODES = new Set<string>(PERSON_DOCUMENT_TYPES.map((o) => o.value));
const COMPANY_CODES = new Set<string>(COMPANY_DOCUMENT_TYPES.map((o) => o.value));

export function isPersonDocumentType(value: string): value is PersonDocumentTypeCode {
  return PERSON_CODES.has(value);
}

export function isCompanyDocumentType(value: string): value is CompanyDocumentTypeCode {
  return COMPANY_CODES.has(value);
}

/** Normaliza a un código del catálogo o al default del tipo de cliente. */
export function matchPersonDocumentType(raw: string | null | undefined): PersonDocumentTypeCode {
  const code = String(raw ?? '')
    .trim()
    .toUpperCase();
  return isPersonDocumentType(code) ? code : DEFAULT_PERSON_DOCUMENT_TYPE;
}
