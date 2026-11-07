/**
 * Convierte permissionCodes ↔ estado de la matriz Ver / Editar / Eliminar.
 *
 * Al guardar se unen los códigos de la matriz con los que no están catalogados,
 * para no borrar claims como `nav.plan`.
 */
import {
  ROLE_MATRIX_CODES,
  ROLE_MODULE_DEFINITIONS,
  RoleModuleDefinition,
} from '../constants/role-modules';

export interface RoleModuleState {
  view: boolean;
  edit: boolean;
  delete: boolean;
  extras: Record<string, boolean>;
}

export type RoleMatrixState = Record<string, RoleModuleState>;

export function emptyModuleState(module: RoleModuleDefinition): RoleModuleState {
  const extras: Record<string, boolean> = {};
  for (const extra of module.extras ?? []) {
    extras[extra.code] = false;
  }
  return { view: false, edit: false, delete: false, extras };
}

export function matrixFromCodes(codes: readonly string[]): RoleMatrixState {
  const set = new Set(codes);
  const state: RoleMatrixState = {};
  for (const module of ROLE_MODULE_DEFINITIONS) {
    const extras: Record<string, boolean> = {};
    for (const extra of module.extras ?? []) {
      extras[extra.code] = set.has(extra.code);
    }
    const editCodes = module.edit ?? [];
    state[module.id] = {
      view: set.has(module.view),
      edit: editCodes.length > 0 && editCodes.every((code) => set.has(code)),
      delete: !!module.delete && set.has(module.delete),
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
      next.add(module.view);
    }
    if (row.edit) {
      for (const code of module.edit ?? []) {
        next.add(code);
      }
    }
    if (row.delete && module.delete) {
      next.add(module.delete);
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

export function applyMatrixToggle(
  state: RoleMatrixState,
  module: RoleModuleDefinition,
  action: 'view' | 'edit' | 'delete' | string,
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
      row.delete = false;
      for (const key of Object.keys(row.extras)) {
        row.extras[key] = false;
      }
    }
  } else if (action === 'edit') {
    row.edit = checked;
    if (checked) {
      row.view = true;
    }
  } else if (action === 'delete') {
    row.delete = checked;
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
