/**
 * Definición de un filtro de barra.
 */
export type FleetFilterControlType = 'text' | 'select';

export interface FleetFilterOption {
  value: string;
  label: string;
}

export interface FleetFilterControl {
  key: string;
  label: string;
  type: FleetFilterControlType;
  placeholder?: string;
  options?: FleetFilterOption[];
}

export type FleetFilterValues = Record<string, string>;

/** True if any filter value is non-empty (trimmed). */
export function hasActiveFilters(values: FleetFilterValues): boolean {
  return Object.values(values).some((v) => !!v && String(v).trim() !== '');
}
