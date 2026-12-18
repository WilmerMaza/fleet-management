/**
 * Diálogo cabina: QR Add-to-Wallet (Apple / Google).
 *
 * Muestra el código QR emitido para que el cliente agregue su tarjeta de
 * fidelidad al monedero del teléfono, junto con copia directa del enlace
 * de instalación con confirmación visual en sitio.
 */
import { Component, OnDestroy, computed, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { BrandThemeService } from '../../core/branding/brand-theme.service';

export interface LoyaltyCardQrDialogData {
  programName: string;
  customerName: string;
  qrObjectUrl: string;
  installUrl: string;
  providerLabel?: string;
}

@Component({
  selector: 'app-loyalty-card-qr-dialog',
  imports: [MatDialogModule, MatButtonModule, MatIconModule],
  templateUrl: './loyalty-card-qr-dialog.html',
  styleUrl: './loyalty-card-qr-dialog.scss',
})
export class LoyaltyCardQrDialogComponent implements OnDestroy {
  readonly data = inject<LoyaltyCardQrDialogData>(MAT_DIALOG_DATA);
  private readonly brandTheme = inject(BrandThemeService);

  readonly copyState = signal<'idle' | 'copied' | 'error'>('idle');
  readonly brandSymbolUrl = computed(
    () => this.brandTheme.identity()?.symbolUrl || '/brand/konti-symbol.svg',
  );

  private copyResetTimer: ReturnType<typeof setTimeout> | null = null;

  ngOnDestroy(): void {
    if (this.copyResetTimer !== null) {
      clearTimeout(this.copyResetTimer);
      this.copyResetTimer = null;
    }
    if (this.data.qrObjectUrl.startsWith('blob:')) {
      URL.revokeObjectURL(this.data.qrObjectUrl);
    }
  }

  async copyLink(): Promise<void> {
    if (this.copyResetTimer !== null) {
      clearTimeout(this.copyResetTimer);
      this.copyResetTimer = null;
    }
    try {
      await navigator.clipboard.writeText(this.data.installUrl);
      this.copyState.set('copied');
    } catch {
      this.copyState.set('error');
    }
    this.copyResetTimer = setTimeout(() => {
      this.copyState.set('idle');
      this.copyResetTimer = null;
    }, 2200);
  }
}
