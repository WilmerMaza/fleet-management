/**
 * Semilla de roles de sistema a partir del mapa estático de permisos.
 *
 * El mock vive en data-access y el mapa en core: esta función se llama desde
 * el repositorio mock (única costura). HTTP no usa este archivo.
 */
import { ROLE_LABELS } from '../../core/auth/role-labels.constants';
import { ROLE_PERMISSIONS } from '../../core/permissions/role-permissions.map';
import { Role, RoleCode } from '../models';

const ROLE_DESCRIPTIONS: Readonly<Record<RoleCode, string>> = {
  ADMIN: 'Usuarios, roles y el resto del negocio.',
  OPERATOR: 'Órdenes, clientes y vehículos del día a día.',
  TECHNICIAN: 'Completar servicios y adjuntar evidencias.',
  INVENTORY: 'Existencias, movimientos e insumos.',
  FLEET_MANAGER: 'Flotas, vehículos y mantenimiento.',
  CUSTOMER: 'Consulta de sus vehículos y órdenes.',
};

export function buildSystemRoles(businessId: string, stamp: string): Role[] {
  return (Object.keys(ROLE_PERMISSIONS) as RoleCode[]).map((code) => ({
    id: `role-${code.toLowerCase()}`,
    businessId,
    code,
    name: ROLE_LABELS[code],
    description: ROLE_DESCRIPTIONS[code],
    isSystem: true,
    permissionCodes: [...ROLE_PERMISSIONS[code]],
    createdAt: stamp,
    updatedAt: stamp,
  }));
}
