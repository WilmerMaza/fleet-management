/**
 * Contrato de repositorio de fidelización.
 */
import { Observable } from 'rxjs';
import {
  CreateLoyaltyProgramPayload,
  ListLoyaltyProgramsQuery,
  LoyaltyCard,
  LoyaltyCardLookup,
  LoyaltyEnrollment,
  LoyaltyPassDesign,
  LoyaltyPassDesignPayload,
  LoyaltyPassPreviewRequest,
  LoyaltyProgram,
  LoyaltyProgramPublication,
  LoyaltyProgramStatus,
  LoyaltyPublicationSyncResult,
  LoyaltyPublishResult,
  LoyaltyReward,
  LoyaltyWalletPass,
  LoyaltyWalletProvider,
  LoyaltyWalletStatus,
  RecordLoyaltyVisitResult,
  UpdateLoyaltyProgramPayload,
  VoidLoyaltyVisitResult,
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
  /** Guarda el borrador del diseño; no cambia las tarjetas emitidas. */
  abstract savePassDesign(
    businessId: string,
    programId: string,
    payload: LoyaltyPassDesignPayload,
  ): Observable<LoyaltyPassDesign>;
  /** SVG de los sellos con el renderizador de Wallet (no guarda nada). */
  abstract previewPassDesign(
    businessId: string,
    programId: string,
    request: LoyaltyPassPreviewRequest,
  ): Observable<string>;
  abstract getPublication(
    businessId: string,
    programId: string,
  ): Observable<LoyaltyProgramPublication>;
  /** Publica la revisión `revision` del borrador y actualiza los pases emitidos. */
  abstract publishPassDesign(
    businessId: string,
    programId: string,
    revision: number,
  ): Observable<LoyaltyPublishResult>;
  /** Continúa con los pases pendientes; `includeFailed` reintenta los fallidos. */
  abstract syncPublication(
    businessId: string,
    programId: string,
    includeFailed?: boolean,
  ): Observable<LoyaltyPublicationSyncResult>;
  /** Foto de fondo del borrador; queda en `passDesign.stripUrl`. */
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
  /** Cabina: cédula / NIT escrito o leído del QR del pase. */
  abstract lookupCardsByDocument(
    businessId: string,
    document: string,
  ): Observable<LoyaltyCardLookup[]>;
  abstract voidVisit(
    businessId: string,
    visitId: string,
    reason: string,
  ): Observable<VoidLoyaltyVisitResult>;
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
