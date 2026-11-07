/**
 * Matriz de permisos: ids de módulo ↔ códigos y reglas de dependencia.
 */
import { FleetPermission } from '../../../../core/permissions/permissions';
import { ROLE_MODULE_DEFINITIONS } from '../constants/role-modules';
import {
  applyMatrixToggle,
  codesFromMatrix,
  matrixFromCodes,
  roleCodeFromName,
} from './role-permission-matrix';

describe('role-permission-matrix', () => {
  it('reconoce ver/editar/eliminar y conserva códigos fuera del catálogo', () => {
    const codes = [
      FleetPermission.NavCustomers,
      FleetPermission.CustomersWrite,
      FleetPermission.NavPlan,
    ];
    const state = matrixFromCodes(codes);
    expect(state['customers'].view).toBe(true);
    expect(state['customers'].edit).toBe(true);
    expect(state['customers'].delete).toBe(false);
    expect(codesFromMatrix(state, codes)).toEqual(
      expect.arrayContaining([
        FleetPermission.NavCustomers,
        FleetPermission.CustomersWrite,
        FleetPermission.NavPlan,
      ]),
    );
  });

  it('sin ver se apagan editar, eliminar y extras', () => {
    const customers = ROLE_MODULE_DEFINITIONS.find((item) => item.id === 'customers')!;
    const orders = ROLE_MODULE_DEFINITIONS.find((item) => item.id === 'orders')!;
    let state = matrixFromCodes([
      FleetPermission.NavCustomers,
      FleetPermission.CustomersWrite,
      FleetPermission.NavOrders,
      FleetPermission.OrdersComplete,
    ]);
    state = applyMatrixToggle(state, customers, 'view', false);
    state = applyMatrixToggle(state, orders, 'view', false);
    expect(state['customers'].edit).toBe(false);
    expect(state['orders'].extras[FleetPermission.OrdersComplete]).toBe(false);
  });

  it('editar enciende ver', () => {
    const customers = ROLE_MODULE_DEFINITIONS.find((item) => item.id === 'customers')!;
    const state = applyMatrixToggle(matrixFromCodes([]), customers, 'edit', true);
    expect(state['customers'].view).toBe(true);
    expect(state['customers'].edit).toBe(true);
  });

  it('slugifica el código del rol', () => {
    expect(roleCodeFromName('Supervisor de taller')).toBe('SUPERVISOR_DE_TALLER');
  });
});
