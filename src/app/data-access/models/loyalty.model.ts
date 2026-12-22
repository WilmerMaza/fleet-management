/**
 * Contratos de fidelización (API 26-loyalty).
 */
export type LoyaltyProgramStatus = 'DRAFT' | 'ACTIVE' | 'PAUSED' | 'ARCHIVED';

/** Icono vectorial del sello; el API lo dibuja una vez por visita requerida. */
export type LoyaltyStampIcon = 'circle' | 'drop' | 'star' | 'heart' | 'cup' | 'gift';

/**
 * Borrador del diseño de tarjeta. Wallet usa la versión publicada
 * (`publishedRevision`); guardar no cambia las tarjetas emitidas.
 */
export interface LoyaltyPassDesign {
  id: string;
  programId: string;
  backgroundColor: string;
  /** Texto (valores) del pase. */
  foregroundColor: string;
  /** Etiquetas del pase Apple. */
  labelColor: string;
  /** Sello completado; null = acento de la marca. */
  stampColor: string | null;
  /** Sello pendiente; null = derivado del fondo. */
  stampPendingColor: string | null;
  stampIcon: LoyaltyStampIcon;
  logoUrl: string | null;
  stripUrl: string | null;
  /** Nombre visible en la tarjeta (si falta, el del programa). */
  headerText: string | null;
  /** Texto complementario. */
  secondaryText: string | null;
  /** Nombre del negocio en la tarjeta. */
  organizationName: string | null;
  rewardDescriptionTemplate: string | null;
  revision: number;
  publishedRevision: number | null;
  publishedAt: string | null;
  hasUnpublishedChanges: boolean;
  updatedAt: string;
}

export interface LoyaltyProgram {
  id: string;
  businessId: string;
  name: string;
  description: string | null;
  visitsRequired: number;
  status: LoyaltyProgramStatus;
  repeatable: boolean;
  startsAt: string | null;
  endsAt: string | null;
  rewardTitle: string | null;
  rewardDescription: string | null;
  passDesign: LoyaltyPassDesign | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateLoyaltyProgramPayload {
  name: string;
  description?: string;
  visitsRequired: number;
  repeatable?: boolean;
  startsAt?: string;
  endsAt?: string;
  rewardTitle: string;
  rewardDescription?: string;
}

export interface LoyaltyPassDesignPayload {
  backgroundColor: string;
  foregroundColor: string;
  labelColor?: string | null;
  stampColor: string | null;
  stampPendingColor: string | null;
  stampIcon: LoyaltyStampIcon;
  headerText: string | null;
  secondaryText: string | null;
  organizationName: string | null;
}

export type LoyaltyPreviewCanvas = 'googleHero' | 'appleStrip';

export interface LoyaltyPassPreviewRequest {
  backgroundColor: string;
  foregroundColor: string;
  stampColor: string | null;
  stampPendingColor: string | null;
  stampIcon: LoyaltyStampIcon;
  visitsInCycle: number;
  visitsRequired?: number;
  canvas: LoyaltyPreviewCanvas;
  withBackground: boolean;
}

export interface LoyaltyProviderPublication {
  provider: LoyaltyWalletProvider;
  total: number;
  synced: number;
  pending: number;
  failed: number;
  lastSyncedAt: string | null;
}

export interface LoyaltyProgramPublication {
  revision: number;
  publishedRevision: number | null;
  publishedAt: string | null;
  hasUnpublishedChanges: boolean;
  activeEnrollments: number;
  activeCards: number;
  providers: LoyaltyProviderPublication[];
  recentErrors: Array<{
    passId: string;
    provider: LoyaltyWalletProvider;
    syncError: string | null;
    updatedAt: string;
  }>;
}

export interface LoyaltyWalletSyncRun {
  processed: number;
  synced: number;
  failed: number;
  /** Pases que siguen pendientes; el cliente repite la sync mientras sea > 0. */
  remaining: number;
}

export interface LoyaltyPublishResult {
  affectedPasses: number;
  sync: LoyaltyWalletSyncRun;
  publication: LoyaltyProgramPublication;
}

export interface LoyaltyPublicationSyncResult {
  sync: LoyaltyWalletSyncRun;
  publication: LoyaltyProgramPublication;
}

export interface UpdateLoyaltyProgramPayload {
  name?: string;
  description?: string | null;
  visitsRequired?: number;
  repeatable?: boolean;
  startsAt?: string | null;
  endsAt?: string | null;
  rewardTitle?: string;
  rewardDescription?: string | null;
}

export interface LoyaltyEnrollment {
  id: string;
  businessId: string;
  programId: string;
  customerId: string;
  status: string;
  enrolledAt: string;
  enrolledByUserId: string;
  source: string | null;
  cardId: string;
}

export interface LoyaltyCard {
  id: string;
  businessId: string;
  enrollmentId: string;
  programId: string;
  customerId: string;
  status: string;
  currentCycle: number;
  visitsInCycle: number;
  totalVisits: number;
  visitsRequired: number;
  visitsNeeded: number;
  lastVisitAt: string | null;
  programName: string;
  programStatus: LoyaltyProgramStatus;
  repeatable: boolean;
}

export interface LoyaltyVisit {
  id: string;
  businessId: string;
  cardId: string;
  cycle: number;
  visitNumber: number;
  status: string;
  occurredAt: string;
  recordedByUserId: string;
  source: string | null;
  idempotencyKey: string;
}

export interface LoyaltyReward {
  id: string;
  businessId: string;
  cardId: string;
  cycle: number;
  status: string;
  title: string;
  description: string | null;
  issuedAt: string;
  redeemedAt: string | null;
}

export interface RecordLoyaltyVisitResult {
  visit: LoyaltyVisit;
  card: LoyaltyCard;
  reward: LoyaltyReward | null;
  replayed: boolean;
}

export interface VoidLoyaltyVisitResult {
  visit: LoyaltyVisit;
  card: LoyaltyCard;
}

/** Cliente encontrado por cédula / NIT (escrito o leído del QR) con sus tarjetas activas. */
export interface LoyaltyCardLookup {
  customer: {
    id: string;
    type: 'PERSON' | 'COMPANY';
    displayName: string;
    documentType: string | null;
    documentNumber: string | null;
    nit: string | null;
  };
  cards: LoyaltyCard[];
}

export interface ListLoyaltyProgramsQuery {
  status?: LoyaltyProgramStatus;
  search?: string;
}

export type LoyaltyWalletProvider = 'APPLE' | 'GOOGLE';

export interface LoyaltyWalletStatus {
  apple: boolean;
  google: boolean;
}

export interface LoyaltyWalletPass {
  id: string;
  businessId: string;
  cardId: string;
  provider: LoyaltyWalletProvider;
  serialNumber: string;
  installUrl: string | null;
  syncStatus: string;
  syncError: string | null;
  passVersion: number;
  lastSyncedAt: string | null;
  revokedAt: string | null;
}
