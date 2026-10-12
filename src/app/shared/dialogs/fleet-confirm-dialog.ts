/**
 * Diálogo de confirmación Fleet sobre MatDialog.
 */
import { Component, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import {
  MAT_DIALOG_DATA,
  MatDialogModule,
  MatDialogRef,
} from '@angular/material/dialog';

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
  private readonly ref = inject(MatDialogRef<FleetConfirmDialogComponent, boolean>);

  cancel(): void {
    this.ref.close(false);
  }

  confirm(): void {
    this.ref.close(true);
  }
}
