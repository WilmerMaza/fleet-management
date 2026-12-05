/**
 * Catálogo de tipos de servicio y órdenes. Los actores de la orden son FKs a
 * `users`; el detalle de quién/cuándo queda también en `audit_logs`.
 *
 * Una orden tiene `items[]` (uno o varios tipos del catálogo). El estado es
 * de la orden, no de cada ítem. Relacionados: 06-service-orders.md, 07-audit.md.
 */
import { Auditable, EntityStatus, ListQuery, ListSortDir } from './common.model';

export interface ServiceType extends Auditable {
  id: string;
  businessId: string;
  code: string;
  name: string;
  category?: string;
  description?: string;
  status: EntityStatus;
  /** Precio de venta (front). API: `salePrice`. Opcional. */
  price?: number;
  parameters?: Record<string, unknown>;
}

export type ServiceOrderStatus = 'DRAFT' | 'OPEN' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';

/** Transiciones de `POST .../status`. Completar usa `POST .../complete`. */
export const SERVICE_ORDER_TRANSITIONS: Record<ServiceOrderStatus, readonly ServiceOrderStatus[]> =
  {
    DRAFT: ['OPEN', 'CANCELLED'],
    OPEN: ['IN_PROGRESS', 'CANCELLED'],
    IN_PROGRESS: ['CANCELLED'],
    COMPLETED: [],
    CANCELLED: [],
  };

export type ServiceOrderListSortBy =
  'orderNumber' | 'openedAt' | 'updatedAt' | 'status' | 'mileage';

export type ServiceOrderListQuery = Omit<ListQuery, 'status'> & {
  status?: ServiceOrderStatus;
  vehicleId?: string;
  sortBy?: ServiceOrderListSortBy;
  sortDir?: ListSortDir;
};

/**
 * `INITIAL`: iba en el alta. `ADDITIONAL`: se agregó con la orden ya abierta
 * y no puede marcarse realizado sin una autorización aprobada.
 */
export type ServiceOrderItemOrigin = 'INITIAL' | 'ADDITIONAL';

export type ServiceItemExecutionStatus =
  'PLANNED' | 'PENDING_AUTHORIZATION' | 'AUTHORIZED' | 'DONE' | 'NOT_PERFORMED';

export type ProductUsageSource = 'SUGGESTED_GENERAL' | 'SUGGESTED_VEHICLE' | 'MANUAL';

export interface ServiceOrderItem {
  id: string;
  serviceTypeId: string;
  serviceTypeCode: string;
  serviceTypeName: string;
  notes?: string;
  productUsages: ServiceOrderProductUsage[];
  /** Ausente en órdenes anteriores al alcance por ítem: se tratan como iniciales. */
  origin?: ServiceOrderItemOrigin;
  /** Ausente en órdenes anteriores: el cierre las trata como previstas y ejecutables. */
  executionStatus?: ServiceItemExecutionStatus;
  authorizationId?: string;
}

/**
 * Cantidades separadas a propósito.
 * `quantity` sigue siendo la prevista para no romper lecturas anteriores.
 * `plannedQuantity` la copia. `reservedQuantity` permanece en 0: crear la
 * orden no reserva. `consumedQuantity` se registra en la ejecución y es la
 * que descuenta el cierre. `deliveredQuantity` queda libre hasta una venta.
 */
export interface ServiceOrderProductUsage {
  productId: string;
  productName: string;
  sku?: string;
  quantity: number;
  unit: string;
  source?: ProductUsageSource;
  suggestedQuantity?: number;
  plannedQuantity?: number;
  reservedQuantity?: number;
  consumedQuantity?: number;
  unusedQuantity?: number;
  deliveredQuantity?: number;
  /** Precio de catálogo copiado al agregar la línea. No se reescribe. */
  unitPrice?: number;
  priceOverridden?: boolean;
  suggestionId?: string;
  ruleId?: string;
}

export function plannedQuantityOf(usage: ServiceOrderProductUsage): number {
  return usage.plannedQuantity ?? usage.quantity;
}

/** Lo que el cierre descuenta. Sin consumo registrado, usa lo previsto. */
export function quantityToConsume(usage: ServiceOrderProductUsage): number {
  if (usage.consumedQuantity != null) {
    return usage.consumedQuantity;
  }
  return plannedQuantityOf(usage);
}

export type ServiceAuthorizationStatus = 'REQUESTED' | 'APPROVED' | 'REJECTED';

/** Decisión registrada por un usuario del taller. No es una firma del portal. */
export interface ServiceAuthorization {
  id: string;
  businessId: string;
  serviceOrderId: string;
  serviceOrderItemId: string;
  status: ServiceAuthorizationStatus;
  note?: string;
  requestedBy: string;
  requestedAt: string;
  decidedBy?: string;
  decidedAt?: string;
  decisionNote?: string;
}

/**
 * Orden de servicio. Actores (todos FK `users.id`):
 * - `createdBy` (Auditable): quién generó el registro.
 * - `operatorUserId`: quién operó en cabina/recepción.
 * - `technicianUserId`: quién ejecutó el trabajo.
 * - `closedByUserId`: quién cerró (complete). Puede coincidir con el operador.
 * Fechas: `createdAt` alta, `openedAt` apertura operativa, `closedAt` cierre.
 */
export interface ServiceOrder extends Auditable {
  id: string;
  businessId: string;
  orderNumber: string;
  customerId: string;
  vehicleId: string;
  status: ServiceOrderStatus;
  openedAt: string;
  closedAt?: string | null;
  mileage: number;
  technicianUserId?: string;
  operatorUserId?: string;
  /** Quién completó la orden. FK `users.id`. */
  closedByUserId?: string;
  observations?: string;
  items: ServiceOrderItem[];
  nextMaintenanceMileage?: number | null;
  nextMaintenanceDate?: string | null;
  maintenanceRule?: 'MILEAGE' | 'TIME' | 'WHICHEVER_FIRST' | null;
  /** Proyección de listado / detalle. Ausente en create/update. */
  vehiclePlate?: string;
  vehicleLabel?: string;
  customerName?: string;
  technicianName?: string;
}
