/**
 * Tipos compartidos de listados y auditoría de alta/edición.
 *
 * `createdBy` / `updatedBy` son FK a `users.id`, no nombres. El display name
 * va en snapshots de `audit_logs` o en proyecciones de lectura.
 */
export type EntityStatus = 'ACTIVE' | 'INACTIVE';

export interface Auditable {
  createdAt: string;
  updatedAt: string;
  /** Usuario que generó el registro. FK `users.id`. */
  createdBy?: string;
  /** Último usuario que persistió un cambio. FK `users.id`. */
  updatedBy?: string;
}

export interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

export type ListSortDir = 'asc' | 'desc';

export interface ListQuery {
  categoryId?: string;
  brandId?: string;
  /** Cliente del taller (p. ej. flotas de una empresa). */
  customerId?: string;
  search?: string;
  page?: number;
  pageSize?: number;
  status?: EntityStatus;
  /** Campo de ordenación del conjunto completo (no de la página). */
  sortBy?: string;
  sortDir?: ListSortDir;
}
