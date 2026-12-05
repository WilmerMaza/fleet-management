import { Auditable, EntityStatus } from './common.model';

export type CustomerType = 'PERSON' | 'COMPANY';

export interface Customer extends Auditable {
  id: string;
  businessId: string;
  type: CustomerType;
  status: EntityStatus;
  // PERSON
  documentType?: string;
  documentNumber?: string;
  firstName?: string;
  lastName?: string;
  // COMPANY
  nit?: string;
  legalName?: string;
  tradeName?: string;
  contactName?: string;
  // shared
  phone?: string;
  email?: string;
  address?: string;
  /** DV colombiano (NIT u otros); opcional hasta emisión FE. */
  verificationDigit?: string;
  /** Municipio (texto); catálogo DIVIPOLA pendiente. */
  municipality?: string;
  /** Departamento (texto). */
  department?: string;
}

export function customerDisplayName(c: Customer): string {
  if (c.type === 'COMPANY') {
    return c.tradeName || c.legalName || c.nit || 'Empresa';
  }
  return [c.firstName, c.lastName].filter(Boolean).join(' ') || c.documentNumber || 'Cliente';
}
