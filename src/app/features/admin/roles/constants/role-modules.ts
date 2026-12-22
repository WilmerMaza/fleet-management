/**
 * Catálogo de módulos para la matriz Ver / Editar de Roles y permisos.
 *
 * Cada acción se traduce a códigos del catálogo de permisos del API
 * (`permissions` del backend, contrato 18): Ver = `<módulo>.read`, Editar =
 * `<módulo>.write`. El menú (`nav.*`) lo deriva `PermissionService` a partir
 * de esos códigos de dominio, así que la matriz no persiste `nav.*`.
 *
 * El primer código de `view` / `edit` es el que decide si la casilla aparece
 * marcada; al guardar se emiten todos. Los códigos que no están aquí (p. ej.
 * `sales.confirm`, sin módulo activo) se conservan al guardar.
 */

export interface RoleModuleExtra {
  readonly code: string;
  readonly label: string;
}

export interface RoleModuleDefinition {
  readonly id: string;
  readonly label: string;
  readonly section: string;
  /** Módulo de negocio (`enabledModules`) que habilita la fila. */
  readonly businessModule: string;
  readonly view: readonly string[];
  readonly edit?: readonly string[];
  readonly extras?: readonly RoleModuleExtra[];
  /** ADMIN no puede quitarse ver/editar (evita cerrarse la puerta). */
  readonly lockForAdmin?: boolean;
}

export const ROLE_MODULE_DEFINITIONS: readonly RoleModuleDefinition[] = [
  {
    id: 'customers',
    label: 'Clientes',
    section: 'Operación',
    businessModule: 'customers',
    view: ['customers.read'],
    edit: ['customers.write'],
  },
  {
    id: 'vehicles',
    label: 'Vehículos',
    section: 'Operación',
    businessModule: 'vehicles',
    view: ['vehicles.read'],
    edit: ['vehicles.write'],
  },
  {
    id: 'fleets',
    label: 'Flotas',
    section: 'Operación',
    businessModule: 'fleets',
    view: ['fleets.read'],
    edit: ['fleets.write'],
  },
  {
    id: 'orders',
    label: 'Órdenes',
    section: 'Operación',
    businessModule: 'orders',
    view: ['orders.read'],
    edit: ['orders.write'],
    extras: [{ code: 'orders.complete', label: 'Completar orden' }],
  },
  {
    id: 'service-catalog',
    label: 'Servicios',
    section: 'Operación',
    businessModule: 'service_catalog',
    view: ['service_catalog.read'],
    edit: ['service_catalog.write'],
  },
  {
    id: 'maintenance',
    label: 'Mantenimiento',
    section: 'Operación',
    businessModule: 'maintenance',
    view: ['maintenance.read'],
  },
  {
    id: 'loyalty',
    label: 'Fidelización',
    section: 'Operación',
    businessModule: 'loyalty',
    view: ['loyalty.read'],
    edit: ['loyalty.write'],
    extras: [
      { code: 'loyalty.redeem', label: 'Redimir recompensas' },
      { code: 'loyalty.void_visit', label: 'Anular visitas' },
    ],
  },
  {
    id: 'inventory',
    label: 'Inventario',
    section: 'Inventario',
    businessModule: 'inventory',
    view: ['inventory.read', 'inventory.categories.read', 'inventory.brands.read'],
    edit: ['inventory.write', 'inventory.categories.write', 'inventory.brands.write'],
    extras: [{ code: 'inventory.adjust', label: 'Ajustar stock' }],
  },
  {
    id: 'suppliers',
    label: 'Proveedores',
    section: 'Inventario',
    businessModule: 'suppliers',
    view: ['suppliers.read'],
    edit: ['suppliers.write'],
  },
  {
    id: 'users',
    label: 'Usuarios',
    section: 'Configuración',
    businessModule: 'users_roles',
    view: ['users.read'],
    edit: ['users.admin'],
    lockForAdmin: true,
  },
  {
    id: 'roles',
    label: 'Roles y permisos',
    section: 'Configuración',
    businessModule: 'users_roles',
    view: ['roles.read'],
    edit: ['roles.write'],
    lockForAdmin: true,
  },
  {
    id: 'branding',
    label: 'Marca',
    section: 'Configuración',
    businessModule: 'branding',
    view: ['settings.branding'],
    lockForAdmin: true,
  },
];

export const ROLE_MATRIX_CODES: ReadonlySet<string> = new Set(
  ROLE_MODULE_DEFINITIONS.flatMap((module) => [
    ...module.view,
    ...(module.edit ?? []),
    ...(module.extras?.map((extra) => extra.code) ?? []),
  ]),
);
