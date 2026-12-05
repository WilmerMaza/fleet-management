/**
 * Helper para abrir diálogos Fleet (confirmación y resultado).
 *
 * Confirmación: foco al contenedor (`autoFocus: 'dialog'`) para anunciar
 * título/mensaje antes que los botones. Resultado: foco al CTA (única acción).
 * Al cerrar, MatDialog restaura el foco al disparador (`restoreFocus`).
 *
 * Paneles: `fleet-*-dialog-panel`. Shell global + footer inset en `styles.scss`
 * (`styles/_dialogs.scss`). Contrato: `design-system/components/DIALOGS.md`.
 *
 * `confirm` emite `true` / `false` / `undefined` (Escape/backdrop).
 * `result` emite al cerrar (CTA, Escape o backdrop); el guardado ya ocurrió.
 */
import { inject, Injectable } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { Observable } from 'rxjs';
import { FleetConfirmDialogComponent, FleetConfirmDialogData } from './fleet-confirm-dialog';
import { FleetResultDialogComponent, FleetResultDialogData } from './fleet-result-dialog';

@Injectable({ providedIn: 'root' })
export class FleetDialogService {
  private readonly dialog = inject(MatDialog);

  confirm(data: FleetConfirmDialogData): Observable<boolean | undefined> {
    const ref = this.dialog.open<FleetConfirmDialogComponent, FleetConfirmDialogData, boolean>(
      FleetConfirmDialogComponent,
      {
        data,
        width: '24rem',
        autoFocus: 'dialog',
        restoreFocus: true,
        panelClass: 'fleet-confirm-dialog-panel',
      },
    );
    return ref.afterClosed();
  }

  /** Feedback post-mutación (éxito/error/info). Un solo CTA. */
  result(data: FleetResultDialogData): Observable<boolean | undefined> {
    const ref = this.dialog.open<FleetResultDialogComponent, FleetResultDialogData, boolean>(
      FleetResultDialogComponent,
      {
        data,
        width: '24rem',
        autoFocus: 'first-tabbable',
        restoreFocus: true,
        panelClass: 'fleet-result-dialog-panel',
      },
    );
    return ref.afterClosed();
  }
}
