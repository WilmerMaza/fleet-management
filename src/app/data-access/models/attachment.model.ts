export type AttachmentEntityType =
  | 'SERVICE_ORDER'
  | 'VEHICLE'
  | 'VEHICLE_DOCUMENT'
  | 'MAINTENANCE'
  | 'INSPECTION';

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
  uploadedBy?: string;
  label?: string;
}
