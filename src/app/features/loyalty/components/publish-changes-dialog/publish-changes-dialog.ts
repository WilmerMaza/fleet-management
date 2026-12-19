/**
 * Confirmación de "Publicar cambios" del diseño de la tarjeta.
 *
 * Muestra el impacto antes de tocar nada: cuántas tarjetas en Wallet se
 * actualizan por proveedor y cómo llega el cambio a cada uno. Reutiliza el
 * shell del diálogo de confirmación (`fleet-confirm-dialog-panel`).
 *
 * Emite `true` solo con el botón Publicar; Escape/backdrop → `undefined`.
 */
import { Component, computed, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { Observable } from 'rxjs';
import { LoyaltyProgramPublication } from '../../../../data-access/models';
import { LOYALTY_PROVIDER_LABEL } from '../../constants/loyalty-form.constants';

export interface PublishChangesDialogData {
  programName: string;
  publication: LoyaltyProgramPublication | null;
}

@Component({
  selector: 'app-publish-changes-dialog',
  imports: [MatDialogModule, MatButtonModule, MatIconModule],
  templateUrl: './publish-changes-dialog.html',
  styleUrl: './publish-changes-dialog.scss',
})
export class PublishChangesDialogComponent {
  readonly data = inject<PublishChangesDialogData>(MAT_DIALOG_DATA);

  readonly providers = computed(() =>
    (this.data.publication?.providers ?? [])
      .filter((p) => p.total > 0)
      .map((p) => ({ ...p, label: LOYALTY_PROVIDER_LABEL[p.provider] })),
  );
  readonly total = computed(() => this.providers().reduce((sum, p) => sum + p.total, 0));
  readonly hasApple = computed(() => this.providers().some((p) => p.provider === 'APPLE'));
  readonly firstPublish = computed(() => this.data.publication?.publishedRevision == null);
}

export function openPublishChangesDialog(
  dialog: MatDialog,
  data: PublishChangesDialogData,
): Observable<boolean | undefined> {
  return dialog
    .open<PublishChangesDialogComponent, PublishChangesDialogData, boolean>(
      PublishChangesDialogComponent,
      {
        data,
        width: '28rem',
        maxWidth: 'calc(100vw - 2rem)',
        autoFocus: 'dialog',
        restoreFocus: true,
        panelClass: 'fleet-confirm-dialog-panel',
      },
    )
    .afterClosed();
}
