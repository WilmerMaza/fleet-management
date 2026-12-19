/**
 * Pestaña Publicación: versión guardada vs publicada y estado en Wallet.
 *
 * Muestra por proveedor cuántas tarjetas hay, cuántas quedaron al día,
 * pendientes o con error, y los últimos errores. Permite continuar una
 * sincronización que quedó a medias o reintentar fallidas sin volver a
 * publicar. Publicar pide confirmación en la página (mismo flujo que Diseño).
 */
import { Component, DestroyRef, computed, inject, input, output, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { DatePipe } from '@angular/common';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { FleetBadgeComponent } from '../../../../shared/badge/fleet-badge';
import { LOYALTY_PROVIDER_LABEL } from '../../constants/loyalty-form.constants';
import { LoyaltyProgramDetailStore } from '../../services/loyalty-program-detail.store';
import { summarizeLoyaltySync } from '../../utils/loyalty-publication-summary';

@Component({
  selector: 'app-loyalty-program-publication',
  imports: [
    DatePipe,
    MatButtonModule,
    MatIconModule,
    MatProgressSpinnerModule,
    FleetBadgeComponent,
  ],
  templateUrl: './loyalty-program-publication.html',
  styleUrl: './loyalty-program-publication.scss',
})
export class LoyaltyProgramPublicationComponent {
  readonly store = inject(LoyaltyProgramDetailStore);
  private readonly destroyRef = inject(DestroyRef);

  readonly canWrite = input(true);
  readonly publishRequested = output<void>();

  readonly providerLabel = LOYALTY_PROVIDER_LABEL;
  readonly sync = computed(() => summarizeLoyaltySync(this.store.publication()));
  readonly hasApple = computed(
    () =>
      this.store.publication()?.providers.some((p) => p.provider === 'APPLE' && p.total > 0) ??
      false,
  );
  readonly syncMessage = signal<string | null>(null);
  readonly syncError = signal<string | null>(null);

  refresh(): void {
    this.syncMessage.set(null);
    this.store.refreshPublication();
  }

  runSync(includeFailed: boolean): void {
    this.syncMessage.set(null);
    this.syncError.set(null);
    this.store
      .sync(includeFailed)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (run) =>
          this.syncMessage.set(
            `${run.synced} actualizadas, ${run.failed} con error` +
              (run.remaining > 0 ? `, ${run.remaining} siguen pendientes.` : '.'),
          ),
        error: (err: Error) =>
          this.syncError.set(err.message || 'No se pudo sincronizar con Wallet.'),
      });
  }
}
