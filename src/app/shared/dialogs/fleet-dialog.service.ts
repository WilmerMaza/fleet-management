/**
 * Helper para abrir el diálogo de confirmación Fleet.
 *
 * Foco: al abrir va al contenedor del diálogo (`autoFocus: 'dialog'`), de modo
 * que el lector de pantalla anuncia título y mensaje antes que los botones y
 * ninguna acción —tampoco la destructiva— queda preseleccionada. Al cerrar,
 * MatDialog devuelve el foco al disparador (`restoreFocus`). Si el disparador
 * era un ítem de `mat-menu` (se destruye al cerrarse), quien abre debe enfocar
 * el trigger del menú tras `afterClosed()`.
 *
 * Emite `true` (confirmar), `false` (cancelar) o `undefined` (Escape/backdrop).
 */
import { inject, Injectable } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { Observable } from 'rxjs';
import { FleetConfirmDialogComponent, FleetConfirmDialogData } from './fleet-confirm-dialog';

@Injectable({ providedIn: 'root' })
export class FleetDialogService {
  private readonly dialog = inject(MatDialog);

  confirm(data: FleetConfirmDialogData): Observable<boolean | undefined> {
    const ref = this.dialog.open<FleetConfirmDialogComponent, FleetConfirmDialogData, boolean>(
      FleetConfirmDialogComponent,
      {
        data,
        width: '28rem',
        autoFocus: 'dialog',
        restoreFocus: true,
      },
    );
    return ref.afterClosed();
  }
}
