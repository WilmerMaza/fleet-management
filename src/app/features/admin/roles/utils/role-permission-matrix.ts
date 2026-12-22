/**
 * Convierte permissionCodes ↔ estado de la matriz Ver / Editar (+ extras).
 *
 * Una casilla aparece marcada si el rol tiene el código principal (el primero
 * de `view` / `edit`); al guardar se emiten todos los códigos de la acción.
 * Se unen con los códigos que no están en la matriz para no borrar permisos
 * de módulos sin fila (p. ej. ventas).
 */
import {
  ROLE_MATRIX_CODES,
  ROLE_MODULE_DEFINITIONS,
  RoleModuleDefinition,
} from '../constants/role-modules';

export interface RoleModuleState {
  view: boolean;
  edit: boolean;
  extras: Record<string, boolean>;
}

export type RoleMatrixState = Record<string, RoleModuleState>;

/** Mismo patrón que valida el API para códigos de rol personalizados. */
export const ROLE_CODE_PATTERN = /^[A-Z][A-Z0-9_]{1,58}$/;

export function emptyModuleState(module: RoleModuleDefinition): RoleModuleState {
  const extras: Record<string, boolean> = {};
  for (const extra of module.extras ?? []) {
    extras[extra.code] = false;
  }
  return { view: false, edit: false, extras };
}

export function matrixFromCodes(codes: readonly string[]): RoleMatrixState {
  const set = new Set(codes);
  const state: RoleMatrixState = {};
  for (const module of ROLE_MODULE_DEFINITIONS) {
    const extras: Record<string, boolean> = {};
    for (const extra of module.extras ?? []) {
      extras[extra.code] = set.has(extra.code);
    }
    const editPrimary = module.edit?.[0];
    state[module.id] = {
      view: set.has(module.view[0]!),
      edit: !!editPrimary && set.has(editPrimary),
      extras,
    };
  }
  return state;
}

export function codesFromMatrix(
  state: RoleMatrixState,
  original: readonly string[] = [],
): string[] {
  const next = new Set<string>();
  for (const module of ROLE_MODULE_DEFINITIONS) {
    const row = state[module.id] ?? emptyModuleState(module);
    if (row.view) {
      module.view.forEach((code) => next.add(code));
    }
    if (row.edit) {
      module.edit?.forEach((code) => next.add(code));
    }
    for (const extra of module.extras ?? []) {
      if (row.extras[extra.code]) {
        next.add(extra.code);
      }
    }
  }
  for (const code of original) {
    if (!ROLE_MATRIX_CODES.has(code)) {
      next.add(code);
    }
  }
  return [...next];
}

/** Cantidad de módulos con al menos Ver. */
export function grantedModuleCount(state: RoleMatrixState): number {
  return Object.values(state).filter((row) => row.view).length;
}

export function applyMatrixToggle(
  state: RoleMatrixState,
  module: RoleModuleDefinition,
  action: 'view' | 'edit' | string,
  checked: boolean,
): RoleMatrixState {
  const row = {
    ...(state[module.id] ?? emptyModuleState(module)),
    extras: { ...(state[module.id]?.extras ?? {}) },
  };
  if (action === 'view') {
    row.view = checked;
    if (!checked) {
      row.edit = false;
      for (const key of Object.keys(row.extras)) {
        row.extras[key] = false;
      }
    }
  } else if (action === 'edit') {
    row.edit = checked;
    if (checked) {
      row.view = true;
    }
  } else {
    row.extras[action] = checked;
    if (checked) {
      row.view = true;
    }
  }
  return { ...state, [module.id]: row };
}

export function roleCodeFromName(name: string): string {
  return name
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '_')
    .replace(/^_|_$/g, '')
    .slice(0, 32);
}

export function isAdminLocked(module: RoleModuleDefinition, roleCode: string): boolean {
  return module.lockForAdmin === true && roleCode === 'ADMIN';
}
