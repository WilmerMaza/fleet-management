/**
 * Contrato de repositorio de fidelización.
 */
import { Observable } from 'rxjs';
import {
  CreateLoyaltyProgramPayload,
  ListLoyaltyProgramsQuery,
  LoyaltyCard,
  LoyaltyEnrollment,
  LoyaltyProgram,
  LoyaltyProgramStatus,
  LoyaltyReward,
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

  /** Link firmado de ficha digital (misma URL del QR). */
  abstract getCardRegistration(
    businessId: string,
    cardId: string,
  ): Observable<{ installUrl: string; expiresAt: string }>;

  /** PNG del QR de registro de tarjeta. */
  abstract getCardRegistrationQr(businessId: string, cardId: string): Observable<Blob>;
}
