/**
 * Empresa registrada en la plataforma KONTI (vista SUPER_ADMIN).
 */
export type PlatformBusinessStatus = 'PENDING' | 'ACTIVE' | 'SUSPENDED' | 'REJECTED';

export interface PlatformBusiness {
  id: string;
  name: string;
  legalName: string | null;
  taxId: string | null;
  email: string | null;
  phone: string | null;
  address: string | null;
  status: PlatformBusinessStatus;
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
