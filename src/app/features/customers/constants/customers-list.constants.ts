/**
 * Configuración estática del listado de clientes.
 *
 * Filtros (copys DC-15 B), columnas (con los anchos mínimos ESTIMATED de D9),
 * acciones de fila, query params del contexto en la URL y tiempos de la
 * tubería de consulta. Inactivo usa `tone-muted` (D11) y Activo el par AA de
 * éxito (D3). El nombre enlaza a la consulta (n.º 22 A) y el documento lleva
 * su tipo delante. "Editar" navega a la página de edición. El enlace del
 * nombre es shared element con el H1 del detalle (KMDS-006).
 *
 * Relacionados: customers.page.ts, utils/customer-format.ts,
 * CUSTOMERS_SPEC.md (Interactions → Listado, Dimensions).
 */
import { customerDetailPath } from '../../../core/navigation/routes';
import { Customer, customerDisplayName } from '../../../data-access/models';
import { FleetFilterControl } from '../../../shared/filters/fleet-filters.models';
import {
  entityPreviewState,
  entityTransitionName,
} from '../../../shared/motion/fleet-entity-preview';
import { FleetTableAction, FleetTableColumn } from '../../../shared/table/fleet-table.models';
import {
  CUSTOMER_EMPTY_VALUE,
  customerDocumentLabel,
  customerStatusLabel,
  customerTypeLabel,
} from '../utils/customer-format';

/** `state` de navegación hacia el detalle: el H1 continúa el nombre (KMDS-006). */
export function customerPreviewState(customer: Customer): Record<string, unknown> {
  return entityPreviewState('customer', customer.id, customerDisplayName(customer));
}

export const CUSTOMER_PAGE_DESCRIPTION =
  'Gestiona las personas naturales y empresas asociadas a tu negocio.';

/** Tamaño de página del mock; el skeleton inicial pinta las mismas filas. */
/** Filas de skeleton ≈ pageSize corto: evitar muro de barras animadas. */
export const CUSTOMER_LIST_SKELETON_ROWS = 8;

export const CUSTOMER_ROW_ACTIONS = {
  view: 'view',
  edit: 'edit',
  deactivate: 'deactivate',
  activate: 'activate',
} as const;

const VIEW_ACTION: FleetTableAction<Customer> = {
  id: CUSTOMER_ROW_ACTIONS.view,
  label: 'Ver detalle',
  icon: 'visibility',
};

export const CUSTOMER_READ_ACTIONS: FleetTableAction<Customer>[] = [VIEW_ACTION];

export const CUSTOMER_WRITE_ACTIONS: FleetTableAction<Customer>[] = [
  VIEW_ACTION,
  { id: CUSTOMER_ROW_ACTIONS.edit, label: 'Editar', icon: 'edit' },
  {
    id: CUSTOMER_ROW_ACTIONS.deactivate,
    label: 'Inactivar',
    icon: 'block',
    visible: (c) => c.status === 'ACTIVE',
  },
  {
    id: CUSTOMER_ROW_ACTIONS.activate,
    label: 'Activar',
    icon: 'check_circle',
    visible: (c) => c.status === 'INACTIVE',
  },
];

/** Debounce del texto de búsqueda (ESTIMATED en la spec). Tipo/Estado/Limpiar son inmediatos. */
export const CUSTOMER_SEARCH_DEBOUNCE_MS = 300;

export const CUSTOMER_LIST_LOAD_ERROR = 'No se pudieron cargar los clientes.';

export const CUSTOMER_FILTER_KEYS = {
  search: 'search',
  type: 'type',
  status: 'status',
} as const;

/** Nombres de los query params del listado (`/app/customers?q=juan&status=ACTIVE&page=2&sort=name&dir=desc`). */
export const CUSTOMER_LIST_URL_PARAMS = {
  search: 'q',
  type: 'type',
  status: 'status',
  page: 'page',
  sortBy: 'sort',
  sortDir: 'dir',
} as const;

export const CUSTOMER_SORT_FIELDS = ['name', 'type', 'document', 'status'] as const;
export type CustomerListSortBy = (typeof CUSTOMER_SORT_FIELDS)[number];

export const CUSTOMER_FILTER_CONTROLS: FleetFilterControl[] = [
  {
    key: CUSTOMER_FILTER_KEYS.search,
    label: 'Buscar',
    type: 'text',
    placeholder: 'Nombre, documento, NIT, correo o teléfono',
  },
  {
    key: CUSTOMER_FILTER_KEYS.type,
    label: 'Tipo de cliente',
    type: 'select',
    options: [
      { value: 'PERSON', label: 'Persona' },
      { value: 'COMPANY', label: 'Empresa' },
    ],
  },
  {
    key: CUSTOMER_FILTER_KEYS.status,
    label: 'Estado',
    type: 'select',
    options: [
      { value: 'ACTIVE', label: 'Activo' },
      { value: 'INACTIVE', label: 'Inactivo' },
    ],
  },
];

export const CUSTOMER_TABLE_COLUMNS: FleetTableColumn<Customer>[] = [
  {
    key: 'name',
    header: 'Nombre',
    value: (c) => customerDisplayName(c),
    className: 'col-name',
    minWidth: '13rem',
    sticky: 'start',
    card: 'title',
    link: (c) => customerDetailPath(c.id),
    linkState: (c) => customerPreviewState(c),
    viewTransitionName: (c) => entityTransitionName('customer', c.id),
    ord: true,
  },
  {
    key: 'type',
    header: 'Tipo',
    type: 'badge',
    value: (c) => customerTypeLabel(c),
    cellClass: () => 'tone-muted',
    minWidth: '7rem',
    card: 'badge',
    ord: true,
  },
  {
    key: 'document',
    header: 'Documento',
    value: (c) => customerDocumentLabel(c),
    className: 'col-doc',
    minWidth: '10rem',
    ord: true,
  },
  {
    key: 'contact',
    header: 'Contacto',
    value: (c) => c.phone || c.email || CUSTOMER_EMPTY_VALUE,
    className: 'col-contact',
    minWidth: '12rem',
  },
  {
    key: 'status',
    header: 'Estado',
    type: 'badge',
    value: (c) => customerStatusLabel(c),
    cellClass: (c) => (c.status === 'ACTIVE' ? 'tone-ok' : 'tone-muted'),
    minWidth: '7rem',
    card: 'badge',
    ord: true,
  },
];
