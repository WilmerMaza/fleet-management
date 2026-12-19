/**
 * Pestaña Resumen: datos clave del programa y del estado en Wallet.
 *
 * Solo lectura; cada bloque lleva a la pestaña donde se edita. Las cifras
 * de afiliados y tarjetas vienen del API (`publication`), no se estiman.
 */
import { Component, computed, inject, output } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { FleetBadgeComponent } from '../../../../shared/badge/fleet-badge';
import {
  LOYALTY_STATUS_LABEL,
  LOYALTY_STATUS_TONE,
  LoyaltyDetailTab,
} from '../../constants/loyalty-form.constants';
import { LoyaltyProgramDetailStore } from '../../services/loyalty-program-detail.store';
import { summarizeLoyaltySync } from '../../utils/loyalty-publication-summary';

@Component({
  selector: 'app-loyalty-program-overview',
  imports: [MatButtonModule, MatIconModule, FleetBadgeComponent],
  templateUrl: './loyalty-program-overview.html',
  styleUrl: './loyalty-program-overview.scss',
})
export class LoyaltyProgramOverviewComponent {
  readonly store = inject(LoyaltyProgramDetailStore);
  readonly goTo = output<LoyaltyDetailTab>();

  readonly statusLabel = LOYALTY_STATUS_LABEL;
  readonly statusTone = LOYALTY_STATUS_TONE;
  readonly sync = computed(() => summarizeLoyaltySync(this.store.publication()));
  readonly cardTitle = computed(() => {
    const program = this.store.program();
    return program?.passDesign?.headerText || program?.name || '';
  });
}
