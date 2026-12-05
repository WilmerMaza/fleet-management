/**
 * Actor de sesión para operaciones de venta (permisos / auditoría).
 */
import { User } from '../../../data-access/models';
import { SaleActor } from '../../../data-access/repositories/sale.repository';

export function saleActorFromUser(user: User): SaleActor {
  return {
    actorUserId: user.id,
    roleCodes: [...user.roleCodes],
    actorName: user.fullName,
  };
}
