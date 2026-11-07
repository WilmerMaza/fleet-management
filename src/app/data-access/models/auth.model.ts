import { Auditable, EntityStatus } from './common.model';

export type RoleCode =
  'ADMIN' | 'OPERATOR' | 'TECHNICIAN' | 'INVENTORY' | 'FLEET_MANAGER' | 'CUSTOMER';

export interface Business extends Auditable {
  id: string;
  name: string;
  nit?: string;
  logoUrl?: string;
  status: EntityStatus;
}

export interface Permission {
  id: string;
  code: string;
  description: string;
}

export interface Role {
  id: string;
  businessId: string;
  code: string;
  name: string;
  description?: string;
  isSystem: boolean;
  permissionCodes: string[];
  createdAt: string;
  updatedAt: string;
}

export interface User extends Auditable {
  id: string;
  /** Negocio de la proyección (sesión o directorio). La membresía real es N:M. */
  businessId: string;
  email: string;
  fullName: string;
  phone?: string;
  status: EntityStatus;
  roleCodes: string[];
}

/** Fila de `user_business_roles`: un usuario en un tenant. */
export interface UserBusinessMembership {
  userId: string;
  businessId: string;
  roleCodes: string[];
  status: EntityStatus;
}

export interface AuthSession {
  accessToken: string;
  refreshToken: string;
  user: User;
  business: Business;
  /** Negocios activos de esta identidad; más de uno ⇒ selector / cambio. */
  availableBusinesses: readonly Pick<Business, 'id' | 'name'>[];
}

export interface LoginRequest {
  email: string;
  password: string;
  businessId?: string;
}
