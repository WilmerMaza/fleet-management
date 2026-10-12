import { Auditable, EntityStatus } from './common.model';

export type RoleCode =
  | 'ADMIN'
  | 'OPERATOR'
  | 'TECHNICIAN'
  | 'INVENTORY'
  | 'FLEET_MANAGER'
  | 'CUSTOMER';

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
  code: RoleCode;
  name: string;
  permissionCodes: string[];
}

export interface User extends Auditable {
  id: string;
  businessId: string;
  email: string;
  fullName: string;
  phone?: string;
  status: EntityStatus;
  roleCodes: RoleCode[];
}

export interface AuthSession {
  accessToken: string;
  refreshToken: string;
  user: User;
  business: Business;
}

export interface LoginRequest {
  email: string;
  password: string;
  businessId?: string;
}

export interface AuditLog {
  id: string;
  businessId: string;
  actorUserId: string;
  action: string;
  entityType: string;
  entityId: string;
  metadata?: Record<string, unknown>;
  createdAt: string;
}
