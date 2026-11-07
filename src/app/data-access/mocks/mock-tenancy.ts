/**
 * Proyección de usuario al negocio activo a partir de `user_business_roles`.
 *
 * Si no hay membresía (semillas antiguas en tests), cae al `businessId` de la
 * fila. El listado y el login no mezclan tenants.
 */
import { Business, EntityStatus, User } from '../models';
import { mockDb } from './mock-db';

export type BusinessOption = Pick<Business, 'id' | 'name'>;

export function membershipsOf(userId: string, businessId?: string) {
  return mockDb.memberships.filter(
    (item) => item.userId === userId && (!businessId || item.businessId === businessId),
  );
}

export function projectUser(user: User, businessId: string): User | null {
  const membership = mockDb.memberships.find(
    (item) => item.userId === user.id && item.businessId === businessId,
  );
  if (membership) {
    return {
      ...user,
      businessId,
      roleCodes: [...membership.roleCodes],
      status: membership.status,
    };
  }
  if (user.businessId === businessId) {
    return { ...user, roleCodes: [...user.roleCodes] };
  }
  return null;
}

export function usersInBusiness(businessId: string): User[] {
  const byId = new Map<string, User>();
  for (const membership of mockDb.memberships.filter((item) => item.businessId === businessId)) {
    const identity = mockDb.users.find((item) => item.id === membership.userId);
    if (!identity) {
      continue;
    }
    byId.set(identity.id, {
      ...identity,
      businessId,
      roleCodes: [...membership.roleCodes],
      status: membership.status,
    });
  }
  for (const user of mockDb.users) {
    if (user.businessId === businessId && !byId.has(user.id)) {
      byId.set(user.id, { ...user, roleCodes: [...user.roleCodes] });
    }
  }
  return [...byId.values()];
}

export function activeBusinessOptions(userId: string): BusinessOption[] {
  const ids = new Set<string>();
  for (const membership of membershipsOf(userId)) {
    if (membership.status === 'ACTIVE') {
      ids.add(membership.businessId);
    }
  }
  const identity = mockDb.users.find((item) => item.id === userId);
  if (identity?.status === 'ACTIVE') {
    ids.add(identity.businessId);
  }
  return mockDb.businesses
    .filter((business) => business.status === 'ACTIVE' && ids.has(business.id))
    .map((business) => ({ id: business.id, name: business.name }));
}

export function upsertMembership(
  userId: string,
  businessId: string,
  roleCodes: string[],
  status: EntityStatus,
): void {
  const index = mockDb.memberships.findIndex(
    (item) => item.userId === userId && item.businessId === businessId,
  );
  const next = { userId, businessId, roleCodes: [...roleCodes], status };
  if (index >= 0) {
    mockDb.memberships[index] = next;
  } else {
    mockDb.memberships.push(next);
  }
}
