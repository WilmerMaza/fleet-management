/**
 * Contratos de fidelización (API 26-loyalty).
 */
export type LoyaltyProgramStatus = 'DRAFT' | 'ACTIVE' | 'PAUSED' | 'ARCHIVED';

export interface LoyaltyPassDesign {
  id: string;
  programId: string;
  backgroundColor: string;
  foregroundColor: string;
  labelColor: string;
  stampIcon: 'check' | 'oil_drop';
  logoUrl: string | null;
  stripUrl: string | null;
  headerText: string | null;
  secondaryText: string | null;
  organizationName: string | null;
  rewardDescriptionTemplate: string | null;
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
  labelColor: string;
  stampIcon: 'check' | 'oil_drop';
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
