/**
 * Matriz de permisos: ids de módulo ↔ códigos del API y reglas de dependencia.
 */
import { ROLE_MODULE_DEFINITIONS } from '../constants/role-modules';
import {
  applyMatrixToggle,
  codesFromMatrix,
  grantedModuleCount,
  matrixFromCodes,
  ROLE_CODE_PATTERN,
  roleCodeFromName,
} from './role-permission-matrix';

const moduleById = (id: string) => ROLE_MODULE_DEFINITIONS.find((item) => item.id === id)!;

describe('role-permission-matrix', () => {
  it('reconoce ver/editar con códigos del API y conserva códigos fuera de la matriz', () => {
    const codes = ['customers.read', 'customers.write', 'sales.confirm'];
    const state = matrixFromCodes(codes);
    expect(state['customers'].view).toBe(true);
    expect(state['customers'].edit).toBe(true);
    expect(state['vehicles'].view).toBe(false);
    expect(codesFromMatrix(state, codes)).toEqual(
      expect.arrayContaining(['customers.read', 'customers.write', 'sales.confirm']),
    );
  });

  it('ver inventario emite también lectura de categorías y marcas', () => {
    const state = applyMatrixToggle(matrixFromCodes([]), moduleById('inventory'), 'view', true);
    expect(codesFromMatrix(state)).toEqual(
      expect.arrayContaining([
        'inventory.read',
        'inventory.categories.read',
        'inventory.brands.read',
      ]),
    );
  });

  it('no emite códigos nav.* ni *.delete (el API no los tiene)', () => {
    let state = matrixFromCodes([]);
    for (const module of ROLE_MODULE_DEFINITIONS) {
      state = applyMatrixToggle(state, module, module.edit ? 'edit' : 'view', true);
    }
    const codes = codesFromMatrix(state);
    expect(codes.some((code) => code.startsWith('nav.'))).toBe(false);
    expect(codes.some((code) => code.endsWith('.delete'))).toBe(false);
  });

  it('sin ver se apagan editar y extras', () => {
    let state = matrixFromCodes([
      'customers.read',
      'customers.write',
      'orders.read',
      'orders.complete',
    ]);
    state = applyMatrixToggle(state, moduleById('customers'), 'view', false);
    state = applyMatrixToggle(state, moduleById('orders'), 'view', false);
    expect(state['customers'].edit).toBe(false);
    expect(state['orders'].extras['orders.complete']).toBe(false);
    expect(grantedModuleCount(state)).toBe(0);
  });

  it('editar enciende ver', () => {
    const state = applyMatrixToggle(matrixFromCodes([]), moduleById('customers'), 'edit', true);
    expect(state['customers'].view).toBe(true);
    expect(state['customers'].edit).toBe(true);
  });

  it('slugifica el código del rol y lo valida como el API', () => {
    expect(roleCodeFromName('Supervisor de taller')).toBe('SUPERVISOR_DE_TALLER');
    expect(ROLE_CODE_PATTERN.test(roleCodeFromName('Jefe de patio'))).toBe(true);
    expect(ROLE_CODE_PATTERN.test(roleCodeFromName('2do turno'))).toBe(false);
  });
});
