/**
 * Etiquetas de `audit_logs` para la línea de tiempo de una orden.
 *
 * Relacionados: order-detail.page.ts, docs/api-contracts/07-audit.md.
 */
import { AuditLog, ServiceOrderStatus } from '../../../data-access/models';
import { SERVICE_ORDER_STATUS_LABEL } from '../../../shared/status/fleet-status-labels';

export function orderActivityTitle(log: AuditLog): string {
  switch (log.action) {
    case 'SERVICE_ORDER_CREATED':
      return 'Orden creada';
    case 'SERVICE_ORDER_STATUS_CHANGED': {
      const from = statusLabel(log.metadata?.fromStatus);
      const to = statusLabel(log.metadata?.toStatus);
      return `Estado: ${from} → ${to}`;
    }
    case 'SERVICE_ORDER_COMPLETED':
      return 'Orden completada';
    case 'ATTACHMENT_UPLOADED':
      return `Evidencia: ${log.metadata?.fileName || 'archivo'}`;
    case 'ATTACHMENT_DELETED':
      return `Evidencia eliminada: ${log.metadata?.fileName || 'archivo'}`;
    case 'ORDER_ITEM_ADDED':
      return `Servicio agregado: ${log.metadata?.serviceTypeName || 'servicio'}`;
    case 'ORDER_PRODUCT_CHANGED':
      return `Producto de la orden: ${log.metadata?.productName || 'línea'}`;
    case 'CONSUMPTION_RECORDED':
      return `Uso registrado: ${log.metadata?.productName || 'producto'}`;
    case 'SERVICE_ITEM_RESULT':
      return `Resultado: ${log.metadata?.serviceTypeName || 'servicio'}`;
    case 'SERVICE_AUTHORIZATION_REQUESTED':
      return `Autorización pedida: ${log.metadata?.serviceTypeName || 'servicio'}`;
    case 'SERVICE_AUTHORIZATION_DECIDED':
      return `Autorización: ${log.metadata?.toStatus || 'decisión'}`;
    default:
      return log.action;
  }
}

export function orderActivityActor(log: AuditLog): string {
  return (
    log.metadata?.actorName ||
    log.metadata?.closedByName ||
    log.metadata?.operatorName ||
    log.metadata?.uploadedByName ||
    log.metadata?.createdByName ||
    log.metadata?.technicianName ||
    '—'
  );
}

function statusLabel(value?: string): string {
  if (!value) {
    return '—';
  }
  return SERVICE_ORDER_STATUS_LABEL[value as ServiceOrderStatus] ?? value;
}
