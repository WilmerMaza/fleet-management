/**
 * Diálogo de confirmación Fleet sobre MatDialog.
 *
 * Botones del sistema Material + tokens KONTI (n.º 38): Cancelar
 * `mat-stroked-button`, Confirmar `mat-flat-button` petrol o destructivo
 * (`.is-danger`) si `data.danger`. Cierran con `mat-dialog-close`
 * (`false` / `true`). MatDialog aporta focus trap, Escape (cierra con
 * `undefined`) y retorno del foco al disparador.
 *
 * Consumidores: `FleetDialogService.confirm` (Clientes inactivar/descarte,
 * Vehículos, Flotas, Inventario, Catálogo de servicios).
 *
 * Relacionados: fleet-dialog.service.ts (apertura y foco inicial).
 */
import { Component, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';

export interface FleetConfirmDialogData {
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
}

@Component({
  selector: 'fleet-confirm-dialog',
  imports: [MatDialogModule, MatButtonModule],
  templateUrl: './fleet-confirm-dialog.html',
  styleUrl: './fleet-confirm-dialog.scss',
})
export class FleetConfirmDialogComponent {
  readonly data = inject<FleetConfirmDialogData>(MAT_DIALOG_DATA);
}
