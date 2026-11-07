/**
 * Permisos de venta que el mock resuelve desde el rol del usuario de sesión.
 *
 * Las mismas cadenas viven en `FleetPermission` para el menú. El backend
 * deberá leerlas del token, no del cuerpo que envíe el navegador.
 */
import { RoleCode } from '../models';

export const SalePermission = {
  Read: 'nav.sales',
  Create: 'sales.create',
  DraftWrite: 'sales.draft.write',
  Confirm: 'sales.confirm',
  PriceOverride: 'sales.price.override',
  Discount: 'sales.discount',
  Payment: 'sales.payment.write',
  Cancel: 'sales.cancel',
  Sensitive: 'sales.sensitive.read',
} as const;

export type SalePermissionCode = (typeof SalePermission)[keyof typeof SalePermission];

const OPERATOR: readonly SalePermissionCode[] = [
  SalePermission.Read,
  SalePermission.Create,
  SalePermission.DraftWrite,
  SalePermission.Confirm,
  SalePermission.Discount,
  SalePermission.Payment,
  SalePermission.Cancel,
];

const BY_ROLE: Record<RoleCode, readonly SalePermissionCode[]> = {
  ADMIN: [...OPERATOR, SalePermission.PriceOverride, SalePermission.Sensitive],
  OPERATOR,
  TECHNICIAN: [],
  INVENTORY: [],
  FLEET_MANAGER: [],
  CUSTOMER: [],
};

export function salePermissionsFor(roles: readonly string[]): ReadonlySet<string> {
  const granted = new Set<string>();
  for (const role of roles) {
    for (const code of BY_ROLE[role as RoleCode] ?? []) {
      granted.add(code);
    }
  }
  return granted;
}
