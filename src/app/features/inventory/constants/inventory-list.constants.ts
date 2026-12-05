/**
 * Copys y configuración del módulo de inventario (vistas Productos / Movimientos).
 *
 * Relacionados: inventory.page.ts, INVENTORY_SPEC.md, doc 11.
 */
import { InventoryMovementType } from '../../../data-access/models';

export type InventoryModuleView = 'products' | 'movements';

export const INVENTORY_PAGE_DESCRIPTION =
  'Administra tus productos y controla las existencias del negocio.';

export const INVENTORY_PAGE_HELP = {
  heading: '¿Para qué sirve Inventario?',
  paragraphs: [
    'Aquí controlas el catálogo de productos del negocio y el historial de movimientos de stock.',
  ],
  bullets: [
    'Productos: altas, precios de venta y umbrales de stock bajo.',
    'Movimientos: entradas, salidas, ajustes y recepciones ya registradas.',
    'Las operaciones (entrada, salida, ajuste, recepción) están arriba; no cambian el stock desde esta lista.',
  ],
} as const;

export const INVENTORY_VIEWS: readonly {
  id: InventoryModuleView;
  label: string;
}[] = [
  { id: 'products', label: 'Productos' },
  { id: 'movements', label: 'Movimientos' },
];

export const INVENTORY_EMPTY = {
  noProducts: {
    title: 'Sin productos',
    description: 'Agrega el primer producto para controlar existencias y precio de venta.',
    action: 'Nuevo producto',
  },
  noResults: {
    title: 'Sin resultados',
    description: 'Ningún producto coincide con los filtros. Ajusta la búsqueda o el estado.',
  },
  noMovements: {
    title: 'Sin movimientos',
    description: 'Cuando haya entradas, salidas o ajustes, el historial aparecerá aquí.',
  },
  noMovementResults: {
    title: 'Sin resultados',
    description: 'Ningún movimiento coincide con los filtros aplicados.',
  },
} as const;

export const INVENTORY_STOCK_FILTER_OPTIONS = [
  { value: 'available', label: 'Disponible' },
  { value: 'low', label: 'Stock bajo' },
  { value: 'out', label: 'Agotado' },
] as const;

export const INVENTORY_MOVEMENT_TYPE_FILTER_OPTIONS: readonly {
  value: InventoryMovementType;
  label: string;
}[] = [
  { value: 'ENTRY', label: 'Entrada' },
  { value: 'EXIT', label: 'Salida' },
  { value: 'ADJUSTMENT', label: 'Ajuste' },
  { value: 'RETURN', label: 'Devolución' },
  { value: 'TRANSFER', label: 'Transferencia' },
];

export const INVENTORY_LIST_LOAD_ERROR = 'No se pudo cargar el inventario.';
export const INVENTORY_MOVEMENTS_LOAD_ERROR = 'No se pudo cargar el historial de movimientos.';
