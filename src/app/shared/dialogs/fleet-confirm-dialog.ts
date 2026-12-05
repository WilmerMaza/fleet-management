/**
 * Diálogo de confirmación Fleet sobre MatDialog (decisión sí/no).
 *
 * Copy izquierda + acciones a la derecha. Warning/Danger llevan icono
 * semántico para diferenciarse de Success/Info (result centrado).
 * CTA: `primary` | `warning` | `danger`. Contrato: DIALOGS.md.
 *
 * Relacionados: fleet-dialog.service.ts, styles/_dialogs.scss.
 */
import { Component, computed, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';

/** Semántica visual del CTA de confirmación. */
export type FleetConfirmTone = 'primary' | 'warning' | 'danger';

export interface FleetConfirmDialogData {
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  /**
   * Tono del botón confirmar.
   * - `primary`: acción normal (marca).
   * - `warning`: inactivar / suspender / deshabilitar.
   * - `danger`: eliminar definitivo / descartar datos no guardados.
   */
  tone?: FleetConfirmTone;
  /**
   * @deprecated Preferir `tone: 'danger'`. Si `tone` no viene, `true` → danger.
   */
  danger?: boolean;
}

/** Resuelve el tono efectivo a partir de `tone` o del flag legado `danger`. */
export function resolveConfirmTone(
  data: Pick<FleetConfirmDialogData, 'tone' | 'danger'>,
): FleetConfirmTone {
  if (data.tone) {
    return data.tone;
  }
  return data.danger ? 'danger' : 'primary';
}

const TONE_ICON: Partial<Record<FleetConfirmTone, string>> = {
  warning: 'warning',
  danger: 'error',
};

@Component({
  selector: 'fleet-confirm-dialog',
  imports: [MatDialogModule, MatButtonModule, MatIconModule],
  templateUrl: './fleet-confirm-dialog.html',
  styleUrl: './fleet-confirm-dialog.scss',
})
export class FleetConfirmDialogComponent {
  readonly data = inject<FleetConfirmDialogData>(MAT_DIALOG_DATA);
  readonly tone = computed(() => resolveConfirmTone(this.data));
  /** Solo warning/danger: primary permanece tipográfico (sin icono). */
  readonly toneIcon = computed(() => TONE_ICON[this.tone()] ?? null);
}
