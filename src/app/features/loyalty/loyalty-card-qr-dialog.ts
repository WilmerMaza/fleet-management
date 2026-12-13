/**
 * Diálogo cabina: QR Add-to-Wallet (Apple / Google).
 */
import { Component, OnDestroy, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';

export interface LoyaltyCardQrDialogData {
  programName: string;
  customerName: string;
  qrObjectUrl: string;
  installUrl: string;
  providerLabel?: string;
}

@Component({
  selector: 'app-loyalty-card-qr-dialog',
  imports: [MatDialogModule, MatButtonModule, MatIconModule, MatProgressSpinnerModule],
  templateUrl: './loyalty-card-qr-dialog.html',
  styleUrl: './loyalty-card-qr-dialog.scss',
})
export class LoyaltyCardQrDialogComponent implements OnDestroy {
  readonly data = inject<LoyaltyCardQrDialogData>(MAT_DIALOG_DATA);

  ngOnDestroy(): void {
    if (this.data.qrObjectUrl.startsWith('blob:')) {
      URL.revokeObjectURL(this.data.qrObjectUrl);
    }
  }

  async copyLink(): Promise<void> {
    try {
      await navigator.clipboard.writeText(this.data.installUrl);
    } catch {
      /* ignore */
    }
  }
}
