/**
 * Registro append-only de acciones críticas (`audit_logs`).
 *
 * Es la fuente de verdad de quién hizo qué y cuándo. Las tablas operativas
 * (`service_orders`, `attachments`) guardan FKs vigentes; este log no se
 * actualiza ni se borra. Los nombres en `metadata` son un snapshot para que
 * el historial no se rompa si el usuario se inactiva.
 *
 * Relacionados: docs/api-contracts/07-audit.md, auth.model.ts (User).
 */

export type AuditAction =
  | 'CUSTOMER_CREATED'
  | 'CUSTOMER_UPDATED'
  | 'VEHICLE_CREATED'
  | 'VEHICLE_UPDATED'
  | 'MILEAGE_UPDATED'
  | 'SERVICE_ORDER_CREATED'
  | 'SERVICE_ORDER_STATUS_CHANGED'
  | 'SERVICE_ORDER_COMPLETED'
  | 'INVENTORY_MOVEMENT_CREATED'
  | 'ATTACHMENT_UPLOADED'
  | 'ATTACHMENT_DELETED'
  | 'MAINTENANCE_SCHEDULE_UPSERTED'
  | 'ORDER_ITEM_ADDED'
  | 'ORDER_PRODUCT_CHANGED'
  | 'CONSUMPTION_RECORDED'
  | 'SERVICE_ITEM_RESULT'
  | 'SERVICE_AUTHORIZATION_REQUESTED'
  | 'SERVICE_AUTHORIZATION_DECIDED'
  | 'SUGGESTION_CHANGED'
  | 'SALE_DRAFT_CREATED'
  | 'SALE_LINE_CHANGED'
  | 'SALE_CONFIRMED'
  | 'SALE_PAYMENT_RECORDED'
  | 'SALE_CANCELLED'
  | 'PRICE_OVERRIDDEN';

export type AuditEntityType =
  | 'CUSTOMER'
  | 'VEHICLE'
  | 'SERVICE_ORDER'
  | 'ATTACHMENT'
  | 'INVENTORY_MOVEMENT'
  | 'MAINTENANCE_SCHEDULE'
  | 'VEHICLE_MILEAGE_LOG'
  | 'SALE';

/**
 * Snapshot opcional en `metadata`. El back puede añadir claves; el front
 * no infiere actores si faltan IDs en la entidad o en el log.
 */
export interface AuditLogMetadata {
  orderNumber?: string;
  vehicleId?: string;
  customerId?: string;
  fromStatus?: string;
  toStatus?: string;
  mileage?: number;
  openedAt?: string;
  closedAt?: string;
  createdByUserId?: string;
  createdByName?: string;
  operatorUserId?: string;
  operatorName?: string;
  technicianUserId?: string;
  technicianName?: string;
  closedByUserId?: string;
  closedByName?: string;
  parentEntityType?: string;
  parentEntityId?: string;
  attachmentId?: string;
  fileName?: string;
  mimeType?: string;
  uploadedByName?: string;
  actorName?: string;
  productId?: string;
  productName?: string;
  serviceTypeName?: string;
  saleNumber?: string;
  [key: string]: unknown;
}

export interface AuditLog {
  id: string;
  businessId: string;
  /** FK `users.id` de quien ejecutó la acción (claim JWT `sub`). */
  actorUserId: string;
  action: AuditAction | string;
  entityType: AuditEntityType | string;
  entityId: string;
  metadata?: AuditLogMetadata;
  createdAt: string;
}
