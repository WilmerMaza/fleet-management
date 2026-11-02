/**
 * Metadata de evidencias polimórficas. El archivo vive en storage; aquí
 * quedan padre, quién adjuntó y cuándo.
 *
 * Relacionados: docs/api-contracts/08-attachments.md, 07-audit.md.
 */
export type AttachmentEntityType =
  'SERVICE_ORDER' | 'VEHICLE' | 'VEHICLE_DOCUMENT' | 'MAINTENANCE' | 'INSPECTION';

/**
 * Evidencia polimórfica. El padre es `entityType` + `entityId` (p. ej. orden).
 * `uploadedBy` es FK `users.id`; `uploadedByName` es snapshot de `users.fullName`
 * al adjuntar, para mostrar en auditoría sin listar usuarios.
 */
export interface Attachment {
  id: string;
  businessId: string;
  entityType: AttachmentEntityType;
  entityId: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  url: string;
  uploadedAt: string;
  /** Quién adjuntó. FK `users.id`. Obligatorio en altas nuevas. */
  uploadedBy?: string;
  /** Snapshot de nombre al momento del upload. */
  uploadedByName?: string;
  label?: string;
}
