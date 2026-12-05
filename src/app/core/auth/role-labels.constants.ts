/**
 * Etiquetas legibles de los roles para la identidad del usuario en el topbar.
 *
 * Copy aprobado en DECISIONS.md n.º 9. Si la sesión trae un código que no está
 * en el mapa (p. ej. un rol nuevo del API), se muestra el código tal cual en
 * lugar de ocultarlo.
 *
 * `SUPER_ADMIN` es rol de plataforma (`PlatformRole`), no de negocio.
 */
import { PlatformRole, RoleCode } from '../../data-access/models';

export const ROLE_LABELS: Readonly<Record<RoleCode, string>> = {
  ADMIN: 'Administrador',
  OPERATOR: 'Operador',
  TECHNICIAN: 'Técnico',
  INVENTORY: 'Inventario',
  FLEET_MANAGER: 'Gestor de flota',
  CUSTOMER: 'Cliente',
};

export const PLATFORM_ROLE_LABELS: Readonly<Record<PlatformRole, string>> = {
  SUPER_ADMIN: 'Superadministrador',
};

export const ROLE_LABEL_SEPARATOR = ' · ';
