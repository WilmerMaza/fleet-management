/**
 * Copys, filtros, columnas y query params del listado de órdenes.
 *
 * El enlace del número es shared element con el H1 del detalle (KMDS-006).
 *
 * Relacionados: orders.page.ts, ORDERS_SPEC.md, docs/api-contracts/06-service-orders.md.
 */
import { orderDetailPath } from '../../../core/navigation/routes';
import { ServiceOrder, ServiceOrderListSortBy } from '../../../data-access/models';
import { FleetFilterControl } from '../../../shared/filters/fleet-filters.models';
import {
  entityPreviewState,
  entityTransitionName,
} from '../../../shared/motion/fleet-entity-preview';
import { FleetTableColumn } from '../../../shared/table/fleet-table.models';
import { formatOrderDateTime } from '../utils/order-format';
import {
  SERVICE_ORDER_STATUS_LABEL,
  serviceOrderStatusTone,
} from '../../../shared/status/fleet-status-labels';

/** Título del H1 del detalle: `Orden #<número>`. */
export function orderDetailTitle(order: Pick<ServiceOrder, 'orderNumber'>): string {
  return `Orden #${order.orderNumber}`;
}

/** `state` de navegación hacia el detalle (KMDS-006). */
export function orderPreviewState(
  order: Pick<ServiceOrder, 'id' | 'orderNumber'>,
): Record<string, unknown> {
  return entityPreviewState('order', order.id, orderDetailTitle(order));
}

export const ORDER_PAGE_DESCRIPTION =
  'Órdenes abiertas sin técnico asignado: el equipo las toma del listado y ejecuta desde la ficha.';

export const ORDER_LIST_DEFAULT_PAGE_SIZE = 25;
export const ORDER_LIST_PAGE_SIZES = [10, 25, 50, 100] as const;
export const ORDER_LIST_SKELETON_ROWS = 8;
export const ORDER_SEARCH_DEBOUNCE_MS = 300;
export const ORDER_LIST_LOAD_ERROR = 'No se pudieron cargar las órdenes.';

export const ORDER_FILTER_KEYS = {
  search: 'search',
  status: 'status',
} as const;

export const ORDER_LIST_URL_PARAMS = {
  search: 'q',
  status: 'status',
  page: 'page',
  pageSize: 'size',
  sortBy: 'sort',
  sortDir: 'dir',
} as const;

export const ORDER_SORT_FIELDS: readonly ServiceOrderListSortBy[] = [
  'orderNumber',
  'openedAt',
  'updatedAt',
  'status',
  'mileage',
];

export const ORDER_FILTER_CONTROLS: FleetFilterControl[] = [
  {
    key: ORDER_FILTER_KEYS.search,
    label: 'Buscar',
    type: 'text',
    placeholder: 'Número de orden o placa…',
  },
  {
    key: ORDER_FILTER_KEYS.status,
    label: 'Estado',
    type: 'select',
    options: [
      { value: 'OPEN', label: 'Abierta' },
      { value: 'IN_PROGRESS', label: 'En progreso' },
      { value: 'COMPLETED', label: 'Completada' },
      { value: 'CANCELLED', label: 'Cancelada' },
      { value: 'DRAFT', label: 'Borrador' },
    ],
  },
];

function servicesSummary(order: ServiceOrder): string {
  const names = order.items.map((item) => item.serviceTypeName);
  if (!names.length) {
    return '—';
  }
  if (names.length === 1) {
    return names[0];
  }
  return `${names[0]} +${names.length - 1}`;
}

export const ORDER_TABLE_COLUMNS: FleetTableColumn<ServiceOrder>[] = [
  {
    key: 'orderNumber',
    header: 'Orden',
    value: (o) => o.orderNumber,
    className: 'col-name',
    minWidth: '7rem',
    sticky: 'start',
    link: (o) => orderDetailPath(o.id),
    linkState: (o) => orderPreviewState(o),
    viewTransitionName: (o) => entityTransitionName('order', o.id),
    ord: true,
    card: 'title',
  },
  {
    key: 'vehicle',
    header: 'Vehículo',
    value: (o) => o.vehicleLabel || o.vehiclePlate || '—',
    minWidth: '11rem',
    card: 'meta',
  },
  {
    key: 'services',
    header: 'Servicios',
    value: servicesSummary,
    minWidth: '10rem',
    card: 'meta',
  },
  {
    key: 'status',
    header: 'Estado',
    type: 'badge',
    value: (o) => SERVICE_ORDER_STATUS_LABEL[o.status] ?? o.status,
    cellClass: (o) => `tone-${serviceOrderStatusTone(o.status)}`,
    minWidth: '8rem',
    ord: true,
    card: 'badge',
  },
  {
    key: 'technician',
    header: 'Técnico',
    value: (o) => o.technicianName || '—',
    minWidth: '9rem',
  },
  {
    key: 'openedAt',
    header: 'Apertura',
    value: (o) => formatOrderDateTime(o.openedAt),
    minWidth: '9rem',
    ord: true,
  },
  {
    key: 'updatedAt',
    header: 'Actualización',
    value: (o) => formatOrderDateTime(o.updatedAt),
    minWidth: '9rem',
    ord: true,
  },
];
