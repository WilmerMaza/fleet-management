/**
 * Perfil de cuenta y preferencias personales (sesión /auth/me).
 */
export type NotificationPreferences = {
  inAppOperational: boolean;
  emailOperational: boolean;
};

export type AccountProfile = {
  user: {
    id: string;
    email: string;
    fullName: string;
    roleCodes: string[];
    businessId: string | null;
    status: 'ACTIVE';
    platformRole?: string | null;
    hasPassword: boolean;
    googleLinked: boolean;
    googleLinkedAt: string | null;
    notificationPreferences: NotificationPreferences;
  };
  business: { id: string; name: string; status: string } | null;
  availableBusinesses: { id: string; name: string }[];
};

export type MemberInvitePayload = {
  email: string;
  roleCode: string;
};

export type MemberInviteResult = {
  invitationId: string;
  email: string;
  roleCode: string;
  expiresAt: string;
  emailSent: boolean;
  emailDeliveryId: string | null;
};

export type BusinessInvitationStatus = 'PENDING' | 'ACCEPTED' | 'EXPIRED' | 'REVOKED';

/** Invitación de miembro del negocio (directorio Usuarios). */
export type BusinessInvitation = {
  id: string;
  email: string;
  roleCode: string;
  status: BusinessInvitationStatus;
  expiresAt: string;
  createdAt: string;
  acceptedAt: string | null;
  invitedByEmail: string;
};
