/**
 * Contrato de repositorio de fidelización.
 */
import { Observable } from 'rxjs';
import {
  CreateLoyaltyProgramPayload,
  ListLoyaltyProgramsQuery,
  LoyaltyCard,
  LoyaltyEnrollment,
  LoyaltyPassDesign,
  LoyaltyPassDesignPayload,
  LoyaltyProgram,
  LoyaltyProgramStatus,
  LoyaltyReward,
  LoyaltyWalletPass,
  LoyaltyWalletProvider,
  LoyaltyWalletStatus,
  RecordLoyaltyVisitResult,
  UpdateLoyaltyProgramPayload,
} from '../models/loyalty.model';

export abstract class LoyaltyRepository {
  abstract listPrograms(
    businessId: string,
    query?: ListLoyaltyProgramsQuery,
  ): Observable<LoyaltyProgram[]>;
  abstract getProgram(businessId: string, programId: string): Observable<LoyaltyProgram>;
  abstract createProgram(
    businessId: string,
    payload: CreateLoyaltyProgramPayload,
  ): Observable<LoyaltyProgram>;
  abstract updateProgram(
    businessId: string,
    programId: string,
    payload: UpdateLoyaltyProgramPayload,
  ): Observable<LoyaltyProgram>;
  abstract savePassDesign(
    businessId: string,
    programId: string,
    payload: LoyaltyPassDesignPayload,
  ): Observable<LoyaltyPassDesign>;
  /** Foto de fondo del hero de sellos; queda en `passDesign.stripUrl`. */
  abstract uploadStampBackground(
    businessId: string,
    programId: string,
    file: File,
  ): Observable<LoyaltyPassDesign>;
  abstract removeStampBackground(
    businessId: string,
    programId: string,
  ): Observable<LoyaltyPassDesign>;
  abstract changeProgramStatus(
    businessId: string,
    programId: string,
    status: LoyaltyProgramStatus,
  ): Observable<LoyaltyProgram>;

  abstract enroll(
    businessId: string,
    programId: string,
    customerId: string,
    source?: string,
  ): Observable<LoyaltyEnrollment>;
  abstract listCustomerEnrollments(
    businessId: string,
    customerId: string,
  ): Observable<LoyaltyEnrollment[]>;
  abstract getCard(businessId: string, cardId: string): Observable<LoyaltyCard>;
  abstract listRewards(businessId: string, cardId: string): Observable<LoyaltyReward[]>;
  abstract recordVisit(
    businessId: string,
    cardId: string,
    idempotencyKey: string,
    source?: string,
  ): Observable<RecordLoyaltyVisitResult>;

  abstract getWalletStatus(businessId: string): Observable<LoyaltyWalletStatus>;

  abstract issueWalletPass(
    businessId: string,
    cardId: string,
    provider: LoyaltyWalletProvider,
  ): Observable<LoyaltyWalletPass>;

  /** PNG del QR Add-to-Wallet (`installUrl` del pase). */
  abstract getWalletPassQr(businessId: string, passId: string): Observable<Blob>;
}
