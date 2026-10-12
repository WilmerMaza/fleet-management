/**
 * Helper para abrir el diálogo de confirmación Fleet.
 */
import { inject, Injectable } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { Observable } from 'rxjs';
import {
  FleetConfirmDialogComponent,
  FleetConfirmDialogData,
} from './fleet-confirm-dialog';

@Injectable({ providedIn: 'root' })
export class FleetDialogService {
  private readonly dialog = inject(MatDialog);

  confirm(data: FleetConfirmDialogData): Observable<boolean | undefined> {
    const ref = this.dialog.open(FleetConfirmDialogComponent, {
      data,
      width: '28rem',
      autoFocus: 'dialog',
    });
    return ref.afterClosed();
  }
}
