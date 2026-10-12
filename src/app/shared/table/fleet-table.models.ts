/**
 * Contratos de columna/acción para fleet-table.
 */
export type FleetTableColumnType = 'text' | 'number' | 'badge' | 'date' | 'custom';

export interface FleetTableColumn<T = unknown> {
  key: string;
  header: string;
  type?: FleetTableColumnType;
  /** Acceso a valor; por defecto usa (row as any)[key] */
  value?: (row: T) => unknown;
  className?: string;
  /** Clase por celda (p.ej. tono de badge) */
  cellClass?: (row: T) => string | undefined;
}

export interface FleetTableAction<T = unknown> {
  id: string;
  label: string;
  icon?: string;
  danger?: boolean;
  visible?: (row: T) => boolean;
}

export interface FleetTablePageEvent {
  pageIndex: number;
  pageSize: number;
}
