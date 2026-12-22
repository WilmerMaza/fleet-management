/**
 * Estado de la página de detalle de un programa de fidelización.
 *
 * Una instancia por página (`providers` del componente): programa, estado de
 * publicación en Wallet y las mutaciones que comparten las pestañas.
 *
 * Publicar es explícito y en dos fases: el API copia el borrador a la
 * versión publicada y sincroniza lo que alcanza en ~8 s; aquí se repite
 * `syncPublication` mientras queden pases pendientes, con un tope para no
 * girar indefinidamente si un proveedor deja de responder.
 */
import { Injectable, computed, inject, signal } from '@angular/core';
import { EMPTY, Observable, expand, finalize, last, map, tap } from 'rxjs';
import { AuthService } from '../../../core/auth/auth.service';
import {
  LoyaltyPassDesign,
  LoyaltyProgram,
  LoyaltyProgramPublication,
  LoyaltyProgramStatus,
  LoyaltyWalletSyncRun,
} from '../../../data-access/models';
import { LOYALTY_REPOSITORY } from '../../../data-access/tokens/repositories.tokens';

/** Rondas de sync tras publicar (cada una ≈ 8 s en el API). */
const MAX_SYNC_ROUNDS = 15;

export interface LoyaltyPublishOutcome {
  affectedPasses: number;
  synced: number;
  failed: number;
  remaining: number;
}

@Injectable()
export class LoyaltyProgramDetailStore {
  private readonly repo = inject(LOYALTY_REPOSITORY);
  private readonly auth = inject(AuthService);

  readonly program = signal<LoyaltyProgram | null>(null);
  readonly publication = signal<LoyaltyProgramPublication | null>(null);
  readonly loading = signal(true);
  readonly loadError = signal<string | null>(null);
  readonly publicationError = signal<string | null>(null);
  readonly publishing = signal(false);
  /** Entre tocar «Publicar» y abrir la confirmación (guardar borrador + consultar impacto). */
  readonly preparingPublish = signal(false);
  /** Bloquea los disparadores de publicar mientras se prepara o publica. */
  readonly publishBusy = computed(() => this.publishing() || this.preparingPublish());
  readonly syncProgress = signal<{ synced: number; failed: number; remaining: number } | null>(
    null,
  );

  readonly design = computed(() => this.program()?.passDesign ?? null);
  readonly hasUnpublishedChanges = computed(
    () =>
      this.publication()?.hasUnpublishedChanges ?? this.design()?.hasUnpublishedChanges ?? false,
  );
  readonly affectedPasses = computed(
    () => this.publication()?.providers.reduce((sum, p) => sum + p.total, 0) ?? 0,
  );

  private get businessId(): string {
    return this.auth.businessId();
  }

  load(programId: string): Observable<LoyaltyProgram> {
    this.loading.set(true);
    this.loadError.set(null);
    return this.repo.getProgram(this.businessId, programId).pipe(
      tap({
        next: (program) => {
          this.program.set(program);
          this.loading.set(false);
          this.refreshPublication();
        },
        error: (err: Error) => {
          this.loadError.set(err.message || 'No se pudo cargar el programa.');
          this.loading.set(false);
        },
      }),
    );
  }

  refreshPublication(): void {
    this.fetchPublication().subscribe({ error: () => undefined });
  }

  fetchPublication(): Observable<LoyaltyProgramPublication> {
    const program = this.program();
    if (!program) {
      return EMPTY;
    }
    this.publicationError.set(null);
    return this.repo.getPublication(this.businessId, program.id).pipe(
      tap({
        next: (publication) => this.publication.set(publication),
        error: (err: Error) =>
          this.publicationError.set(err.message || 'No se pudo cargar el estado de Wallet.'),
      }),
    );
  }

  setProgram(program: LoyaltyProgram): void {
    this.program.set(program);
  }

  /** Refleja un borrador recién guardado y marca que hay cambios sin publicar. */
  setDesign(design: LoyaltyPassDesign): void {
    this.program.update((program) => (program ? { ...program, passDesign: design } : program));
    this.publication.update((publication) =>
      publication
        ? {
            ...publication,
            revision: design.revision,
            hasUnpublishedChanges: design.hasUnpublishedChanges,
          }
        : publication,
    );
  }

  changeStatus(status: LoyaltyProgramStatus): Observable<LoyaltyProgram> {
    const program = this.program();
    if (!program) {
      return EMPTY;
    }
    return this.repo
      .changeProgramStatus(this.businessId, program.id, status)
      .pipe(tap((updated) => this.program.set(updated)));
  }

  /** Publica `revision` y sigue sincronizando hasta vaciar los pendientes. */
  publish(revision: number): Observable<LoyaltyPublishOutcome> {
    const program = this.program();
    if (!program) {
      return EMPTY;
    }
    this.publishing.set(true);
    this.syncProgress.set(null);
    let affectedPasses = 0;
    const totals = { synced: 0, failed: 0 };
    return this.repo.publishPassDesign(this.businessId, program.id, revision).pipe(
      tap((result) => {
        affectedPasses = result.affectedPasses;
        this.acceptPublication(result.publication, program.id);
      }),
      map((result) => ({ run: result.sync, round: 0 })),
      expand(({ run, round }) =>
        run.remaining > 0 && round < MAX_SYNC_ROUNDS
          ? this.repo.syncPublication(this.businessId, program.id, false).pipe(
              tap((result) => this.publication.set(result.publication)),
              map((result) => ({ run: result.sync, round: round + 1 })),
            )
          : EMPTY,
      ),
      tap(({ run }) => {
        totals.synced += run.synced;
        totals.failed += run.failed;
        this.syncProgress.set({ ...totals, remaining: run.remaining });
      }),
      last(),
      map(({ run }) => ({ affectedPasses, ...totals, remaining: run.remaining })),
      finalize(() => this.publishing.set(false)),
    );
  }

  /** Continúa con pendientes o reintenta fallidos sin volver a publicar. */
  sync(includeFailed: boolean): Observable<LoyaltyWalletSyncRun> {
    const program = this.program();
    if (!program) {
      return EMPTY;
    }
    this.publishing.set(true);
    return this.repo.syncPublication(this.businessId, program.id, includeFailed).pipe(
      tap((result) => this.publication.set(result.publication)),
      map((result) => result.sync),
      finalize(() => this.publishing.set(false)),
    );
  }

  private acceptPublication(publication: LoyaltyProgramPublication, programId: string): void {
    this.publication.set(publication);
    this.program.update((program) =>
      program && program.id === programId && program.passDesign
        ? {
            ...program,
            passDesign: {
              ...program.passDesign,
              publishedRevision: publication.publishedRevision,
              publishedAt: publication.publishedAt,
              hasUnpublishedChanges: publication.hasUnpublishedChanges,
            },
          }
        : program,
    );
  }
}
