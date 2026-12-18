import { BusinessBranding } from './branding.model';
import { Auditable, EntityStatus } from './common.model';

/** Roles de negocio (tenant). El superadmin de plataforma usa `PlatformRole`. */
export type RoleCode =
  'ADMIN' | 'OPERATOR' | 'TECHNICIAN' | 'INVENTORY' | 'FLEET_MANAGER' | 'CUSTOMER';

export type PlatformRole = 'SUPER_ADMIN';

export interface Business extends Auditable {
  id: string;
  name: string;
  nit?: string;
  logoUrl?: string;
  status: EntityStatus;
  /** Marca blanca (contrato 27); ausente en sesiones de plataforma u onboarding. */
  branding?: BusinessBranding | null;
  /** Módulos habilitados para el negocio (Plan KONTI + overrides de plataforma). */
  enabledModules?: readonly string[];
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
  platformRole?: PlatformRole | null;
  hasPassword?: boolean;
}

/** Fila de `user_business_roles`: un usuario en un tenant. */
export interface UserBusinessMembership {
  userId: string;
  businessId: string;
  roleCodes: string[];
  status: EntityStatus;
}

export interface AuthOnboarding {
  businessId: string;
  businessName: string;
  businessStatus: string;
  registrationStatus: string;
}

export interface AuthSession {
  accessToken: string;
  /** Presente en mocks; con HTTP (D4) el refresh vive en cookie HttpOnly. */
  refreshToken?: string;
  /** CSRF double-submit; el front lo guarda en sessionStorage y lo reenvía. */
  csrfToken?: string;
  user: User;
  business: Business;
  /** Negocios activos de esta identidad; más de uno ⇒ selector / cambio. */
  availableBusinesses: readonly Pick<Business, 'id' | 'name'>[];
  onboarding?: AuthOnboarding | null;
}

export interface LoginRequest {
  email: string;
  password: string;
  businessId?: string;
}

export interface GoogleLoginRequest {
  idToken: string;
  businessId?: string;
  /** Solo en flujo de invitación: permite alta + aceptación con Google. */
  invitationToken?: string;
}
