/**
 * Configuración estática del listado de vehículos.
 *
 * Filtros, columnas, acciones de fila y textos de vacío y error. La placa
 * enlaza a la hoja de vida (n.º 22) y es shared element con su título (KMDS);
 * el enlace lleva la vista previa del título para que el morph tenga destino.
 * "Editar" navega a la página de edición.
 * Inactivo usa `tone-muted` (D11).
 *
 * Relacionados: vehicles.page.ts, VEHICLES_SPEC.md.
 */
import { vehicleLifePath } from '../../../core/navigation/routes';
import { Vehicle } from '../../../data-access/models';
import { FleetFilterControl } from '../../../shared/filters/fleet-filters.models';
import { vehicleTransitionName } from '../../../shared/motion/fleet-view-transition-name.directive';
import { FleetTableAction, FleetTableColumn } from '../../../shared/table/fleet-table.models';
import { vehicleLifePreviewState } from '../utils/vehicle-life-preview';

export const VEHICLE_PAGE_DESCRIPTION =
  'Registra vehículos y abre su hoja de vida. La placa es la búsqueda principal.';

export const VEHICLE_LIST_SKELETON_ROWS = 8;

export const VEHICLE_LIST_LOAD_ERROR = 'No se pudieron cargar los vehículos.';

export const VEHICLE_EMPTY = {
  title: 'Sin vehículos',
  description: 'Registra el primer vehículo para construir su hoja de vida digital.',
  filteredTitle: 'Sin resultados',
  filteredDescription: 'Ningún vehículo coincide con los filtros. Ajusta la búsqueda o el estado.',
  action: 'Nuevo vehículo',
} as const;

export const VEHICLE_FILTER_CONTROLS: FleetFilterControl[] = [
  {
    key: 'search',
    label: 'Buscar',
    type: 'text',
    placeholder: 'Placa, marca, VIN…',
  },
  {
    key: 'status',
    label: 'Estado',
    type: 'select',
    options: [
      { value: 'ACTIVE', label: 'Activo' },
      { value: 'INACTIVE', label: 'Inactivo' },
    ],
  },
];

export const VEHICLE_ROW_ACTIONS = {
  view: 'view',
  edit: 'edit',
  deactivate: 'deactivate',
  activate: 'activate',
} as const;

const VIEW_ACTION: FleetTableAction<Vehicle> = {
  id: VEHICLE_ROW_ACTIONS.view,
  label: 'Ver hoja de vida',
  icon: 'visibility',
};

export const VEHICLE_READ_ACTIONS: FleetTableAction<Vehicle>[] = [VIEW_ACTION];

export const VEHICLE_WRITE_ACTIONS: FleetTableAction<Vehicle>[] = [
  VIEW_ACTION,
  { id: VEHICLE_ROW_ACTIONS.edit, label: 'Editar', icon: 'edit' },
  {
    id: VEHICLE_ROW_ACTIONS.deactivate,
    label: 'Inactivar',
    icon: 'block',
    visible: (v) => v.status === 'ACTIVE',
  },
  {
    id: VEHICLE_ROW_ACTIONS.activate,
    label: 'Activar',
    icon: 'check_circle',
    visible: (v) => v.status === 'INACTIVE',
  },
];

/** Columnas del listado. El nombre del cliente lo resuelve la página. */
export function vehicleTableColumns(
  customerLabel: (customerId: string) => string,
): FleetTableColumn<Vehicle>[] {
  return [
    {
      key: 'plate',
      header: 'Placa',
      value: (v) => v.plate,
      className: 'col-name',
      minWidth: '7rem',
      link: (v) => vehicleLifePath(v.id),
      linkState: (v) => vehicleLifePreviewState(v),
      viewTransitionName: (v) => vehicleTransitionName(v.id),
      card: 'title',
    },
    {
      key: 'vehicle',
      header: 'Vehículo',
      value: (v) => `${v.brand} ${v.line}${v.year ? ` ${v.year}` : ''}`,
      minWidth: '13rem',
      card: 'meta',
    },
    {
      key: 'customer',
      header: 'Cliente',
      value: (v) => customerLabel(v.customerId),
      minWidth: '12rem',
      card: 'meta',
    },
    {
      key: 'mileage',
      header: 'Km',
      type: 'number',
      value: (v) => `${v.currentMileage.toLocaleString('es-CO')} km`,
      minWidth: '7rem',
    },
    {
      key: 'status',
      header: 'Estado',
      type: 'badge',
      value: (v) => (v.status === 'ACTIVE' ? 'Activo' : 'Inactivo'),
      cellClass: (v) => (v.status === 'ACTIVE' ? 'tone-ok' : 'tone-muted'),
      minWidth: '7rem',
      card: 'badge',
    },
  ];
}
