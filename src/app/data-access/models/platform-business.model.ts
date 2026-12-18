/**
 * Empresa registrada en la plataforma KONTI (vista SUPER_ADMIN).
 */
export type PlatformBusinessStatus = 'PENDING' | 'ACTIVE' | 'SUSPENDED' | 'REJECTED';

export type BusinessLineId = 'gestion' | 'comercio' | 'conecta' | 'inteligencia';

export interface PlatformPlan {
  id: string;
  code: string;
  name: string;
  description: string | null;
  modules: string[];
  isActive: boolean;
  isDefault: boolean;
  sortOrder: number;
}

export interface PlatformModuleCatalogItem {
  code: string;
  name: string;
  description: string;
  lineId: BusinessLineId;
  isCore: boolean;
}

export interface PlatformPlansCatalogResponse {
  data: PlatformPlan[];
  catalog: PlatformModuleCatalogItem[];
}

export interface BusinessModuleOverride {
  moduleCode: string;
  enabled: boolean;
  reason: string | null;
}

export interface BusinessModuleOverrideChange {
  moduleCode: string;
  /** `true` activa, `false` desactiva, `null` elimina override (hereda del plan). */
  enabled: boolean | null;
  reason?: string | null;
}

export interface PlatformBusiness {
  id: string;
  name: string;
  legalName: string | null;
  taxId: string | null;
  email: string | null;
  phone: string | null;
  address: string | null;
  status: PlatformBusinessStatus;
  planCode?: string | null;
  planName?: string | null;
  activeMembers: number;
  createdAt: string;
  updatedAt: string;
}

export interface PlatformBusinessDetail {
  id: string;
  name: string;
  legalName: string | null;
  taxId: string | null;
  email: string | null;
  phone: string | null;
  address: string | null;
  status: PlatformBusinessStatus;
  createdAt: string;
  updatedAt: string;
  memberCount: number;
  pendingInvitationCount: number;
  plan?: {
    id: string;
    code: string;
    name: string;
    modules: string[];
  } | null;
  moduleOverrides?: BusinessModuleOverride[];
  effectiveModules?: string[];
}

export interface PlatformBusinessMember {
  userId: string;
  email: string;
  fullName: string;
  status: string;
  roleCodes: string[];
}

export type PlatformInvitationStatus = 'PENDING' | 'ACCEPTED' | 'EXPIRED' | 'REVOKED';

export interface PlatformInvitation {
  id: string;
  email: string;
  roleCode: string;
  status: PlatformInvitationStatus;
  expiresAt: string;
  createdAt: string;
  acceptedAt: string | null;
  invitedByEmail: string;
}

export interface PlatformInvitationCreated {
  invitationId: string;
  email: string;
  roleCode: string;
  expiresAt: string;
  emailSent: boolean;
  emailDeliveryId: string | null;
}

export interface CreatePlatformBusinessPayload {
  name: string;
  legalName?: string;
  taxId?: string;
  email?: string;
  phone?: string;
  address?: string;
  planCode?: string;
  adminEmail: string;
}

export interface CreatePlatformBusinessResult {
  id: string;
  name: string;
  legalName: string | null;
  taxId: string | null;
  email: string | null;
  status: PlatformBusinessStatus;
  createdAt: string;
  invitation: PlatformInvitationCreated;
}

export interface UpdatePlatformBusinessPayload {
  name?: string;
  legalName?: string | null;
  email?: string | null;
  phone?: string | null;
  address?: string | null;
  status?: 'ACTIVE' | 'SUSPENDED';
}

export interface InvitationPreview {
  email: string;
  roleCode: string;
  businessId: string;
  businessName: string;
  expiresAt: string;
  status: string;
}
