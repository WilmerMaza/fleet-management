/**
 * Copys, filtros, columnas y query params del listado de flotas.
 *
 * El enlace del nombre es shared element con el H1 del detalle (KMDS-006).
 *
 * Relacionados: fleets.page.ts, FLEETS_SPEC.md, docs/api-contracts/04-fleets.md.
 */
import { fleetDetailPath } from '../../../core/navigation/routes';
import { Fleet, FleetListSortBy } from '../../../data-access/models';
import { FleetFilterControl } from '../../../shared/filters/fleet-filters.models';
import {
  entityPreviewState,
  entityTransitionName,
} from '../../../shared/motion/fleet-entity-preview';
import { FleetTableAction, FleetTableColumn } from '../../../shared/table/fleet-table.models';

/** `state` de navegación hacia el detalle: el H1 continúa el nombre (KMDS-006). */
export function fleetPreviewState(fleet: Pick<Fleet, 'id' | 'name'>): Record<string, unknown> {
  return entityPreviewState('fleet', fleet.id, fleet.name);
}

export const FLEET_PAGE_DESCRIPTION = 'Agrupación de vehículos por empresa cliente.';

export const FLEET_LIST_DEFAULT_PAGE_SIZE = 25;
export const FLEET_LIST_PAGE_SIZES = [10, 25, 50, 100] as const;
/** Filas de skeleton compactas; no igualar pageSize alto (25). */
export const FLEET_LIST_SKELETON_ROWS = 8;
export const FLEET_SEARCH_DEBOUNCE_MS = 300;
export const FLEET_LIST_LOAD_ERROR = 'No se pudieron cargar las flotas.';

export const FLEET_FILTER_KEYS = {
  search: 'search',
  customerId: 'customerId',
  status: 'status',
} as const;

export const FLEET_LIST_URL_PARAMS = {
  search: 'q',
  customerId: 'customer',
  status: 'status',
  page: 'page',
  pageSize: 'size',
  sortBy: 'sort',
  sortDir: 'dir',
} as const;

export const FLEET_SORT_FIELDS: readonly FleetListSortBy[] = [
  'name',
  'customerName',
  'vehicleCount',
  'status',
];

export const FLEET_FILTER_CONTROLS: FleetFilterControl[] = [
  {
    key: FLEET_FILTER_KEYS.search,
    label: 'Buscar',
    type: 'text',
    placeholder: 'Nombre de flota o cliente…',
  },
  {
    key: FLEET_FILTER_KEYS.customerId,
    label: 'Cliente',
    type: 'select',
    /** Opciones de empresas: las completa `FleetsPage` al cargar clientes. */
    options: [],
  },
  {
    key: FLEET_FILTER_KEYS.status,
    label: 'Estado',
    type: 'select',
    options: [
      { value: 'ACTIVE', label: 'Activa' },
      { value: 'INACTIVE', label: 'Inactiva' },
    ],
  },
];

export const FLEET_TABLE_COLUMNS: FleetTableColumn<Fleet>[] = [
  {
    key: 'name',
    card: 'title',
    header: 'Flota',
    value: (f) => f.name,
    className: 'col-name',
    minWidth: '13rem',
    link: (f) => fleetDetailPath(f.id),
    linkState: (f) => fleetPreviewState(f),
    viewTransitionName: (f) => entityTransitionName('fleet', f.id),
    ord: true,
  },
  {
    key: 'customer',
    card: 'meta',
    header: 'Cliente',
    value: (f) => f.customerName || '—',
    minWidth: '12rem',
    ord: 'customerName',
  },
  {
    key: 'vehicleCount',
    card: 'meta',
    header: 'Vehículos',
    type: 'number',
    value: (f) => f.vehicleCount ?? 0,
    minWidth: '7rem',
    ord: true,
  },
  {
    key: 'status',
    card: 'badge',
    header: 'Estado',
    type: 'badge',
    value: (f) => (f.status === 'ACTIVE' ? 'Activa' : 'Inactiva'),
    cellClass: (f) => (f.status === 'ACTIVE' ? 'tone-ok' : 'tone-muted'),
    minWidth: '7rem',
    ord: true,
  },
];

export const FLEET_ROW_ACTIONS = {
  view: 'view',
  edit: 'edit',
} as const;

const VIEW_ACTION: FleetTableAction<Fleet> = {
  id: FLEET_ROW_ACTIONS.view,
  label: 'Ver detalle',
  icon: 'visibility',
};

export const FLEET_READ_ACTIONS: FleetTableAction<Fleet>[] = [VIEW_ACTION];

export const FLEET_WRITE_ACTIONS: FleetTableAction<Fleet>[] = [
  VIEW_ACTION,
  { id: FLEET_ROW_ACTIONS.edit, label: 'Editar', icon: 'edit' },
];
