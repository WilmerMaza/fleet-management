import { Auditable } from './common.model';

export type DocumentTypeCode = 'SOAT' | 'TECNOMECANICA' | 'SEGURO' | 'IMPUESTO' | 'OTHER';
export type DocumentStatus = 'VALID' | 'EXPIRING' | 'EXPIRED' | 'UNKNOWN';

export interface VehicleDocument extends Auditable {
  id: string;
  businessId: string;
  vehicleId: string;
  type: DocumentTypeCode;
  number?: string;
  issuer?: string;
  issuedAt?: string;
  expiresAt?: string;
  status: DocumentStatus;
  notes?: string;
  attachmentIds: string[];
}
