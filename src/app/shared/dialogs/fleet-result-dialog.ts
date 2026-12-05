/**
 * Diálogo de resultado (éxito / info / error) — feedback tipo SweetAlert.
 *
 * Un solo CTA centrado. Layout propio (body + actions); el reset MDC del
 * panel vive en `styles.scss` (`fleet-result-dialog-panel`). No sustituye
 * `fleet-confirm-dialog` (sí/no).
 *
 * Relacionados: fleet-dialog.service.ts, formularios-fleet.mdc.
 */
import { Component, computed, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';

export type FleetResultTone = 'success' | 'danger' | 'info';

export interface FleetResultDialogData {
  title: string;
  message: string;
  confirmLabel?: string;
  tone?: FleetResultTone;
  /** Ligadura Material Symbols Outlined. */
  icon?: string;
}

const TONE_ICON: Record<FleetResultTone, string> = {
  success: 'check_circle',
  danger: 'error',
  info: 'info',
};

@Component({
  selector: 'fleet-result-dialog',
  imports: [MatDialogModule, MatButtonModule, MatIconModule],
  templateUrl: './fleet-result-dialog.html',
  styleUrl: './fleet-result-dialog.scss',
})
export class FleetResultDialogComponent {
  readonly data = inject<FleetResultDialogData>(MAT_DIALOG_DATA);

  readonly tone = computed<FleetResultTone>(() => this.data.tone ?? 'success');
  readonly icon = computed(() => this.data.icon ?? TONE_ICON[this.tone()]);
  readonly confirmLabel = computed(() => this.data.confirmLabel ?? 'Aceptar');
}
