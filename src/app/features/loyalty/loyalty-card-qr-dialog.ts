/**
 * Diálogo cabina: QR Add-to-Wallet (Apple / Google).
 *
 * Muestra el código QR emitido para que el cliente agregue su tarjeta de
 * fidelidad al monedero del teléfono, junto con copia directa del enlace
 * de instalación con confirmación visual en sitio. Si el negocio tiene ambos
 * Wallet configurados, permite alternar entre Apple y Google sin reabrir.
 *
 * Tocar el QR lo amplía a pantalla completa sobre blanco: en el modal la cámara
 * del cliente enfoca y mide la luz de todo el panel (texto, botones, fondo
 * oscurecido) y tarda en fijarse en el código. Escape o «Reducir» vuelven.
 */
import { Component, OnDestroy, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { filter } from 'rxjs';

const EXPANDED_PANEL_CLASS = 'loyalty-qr-expanded-panel';

export interface LoyaltyWalletQrOption {
  qrObjectUrl: string;
  installUrl: string;
  providerLabel: string;
}

export interface LoyaltyCardQrDialogData {
  programName: string;
  customerName: string;
  qrObjectUrl: string;
  installUrl: string;
  providerLabel?: string;
  /** Segundo proveedor configurado; se emite bajo demanda al alternar. */
  alternativeProvider?: {
    label: string;
    load: () => Promise<LoyaltyWalletQrOption>;
  };
}

@Component({
  selector: 'app-loyalty-card-qr-dialog',
  imports: [MatDialogModule, MatButtonModule, MatIconModule],
  templateUrl: './loyalty-card-qr-dialog.html',
  styleUrl: './loyalty-card-qr-dialog.scss',
})
export class LoyaltyCardQrDialogComponent implements OnDestroy {
  readonly data = inject<LoyaltyCardQrDialogData>(MAT_DIALOG_DATA);
  private readonly ref = inject(MatDialogRef<LoyaltyCardQrDialogComponent>);

  readonly expanded = signal(false);
  readonly copyState = signal<'idle' | 'copied' | 'error'>('idle');
  readonly current = signal<LoyaltyWalletQrOption>({
    qrObjectUrl: this.data.qrObjectUrl,
    installUrl: this.data.installUrl,
    providerLabel: this.data.providerLabel ?? '',
  });
  readonly showingAlternative = signal(false);
  readonly switching = signal(false);
  readonly switchError = signal(false);
  readonly walletName = computed(() => this.current().providerLabel || 'tu Wallet');
  readonly targetLabel = computed(() =>
    this.showingAlternative()
      ? (this.data.providerLabel ?? '')
      : (this.data.alternativeProvider?.label ?? ''),
  );

  private alternativeOption: LoyaltyWalletQrOption | null = null;
  private copyResetTimer: ReturnType<typeof setTimeout> | null = null;

  constructor() {
    // Ampliado, Escape reduce en vez de cerrar todo el diálogo.
    this.ref
      .keydownEvents()
      .pipe(
        filter((event) => event.key === 'Escape' && this.expanded()),
        takeUntilDestroyed(),
      )
      .subscribe((event) => {
        event.preventDefault();
        this.setExpanded(false);
      });
  }

  setExpanded(value: boolean): void {
    if (value === this.expanded()) {
      return;
    }
    this.expanded.set(value);
    this.ref.disableClose = value;
    if (value) {
      this.ref.addPanelClass(EXPANDED_PANEL_CLASS);
    } else {
      this.ref.removePanelClass(EXPANDED_PANEL_CLASS);
    }
  }

  ngOnDestroy(): void {
    if (this.copyResetTimer !== null) {
      clearTimeout(this.copyResetTimer);
      this.copyResetTimer = null;
    }
    for (const url of [this.current().qrObjectUrl, this.alternativeOption?.qrObjectUrl]) {
      if (url?.startsWith('blob:')) {
        URL.revokeObjectURL(url);
      }
    }
  }

  async swapProvider(): Promise<void> {
    const alternative = this.data.alternativeProvider;
    if (!alternative || this.switching()) {
      return;
    }
    if (this.alternativeOption) {
      const currentOption = this.current();
      this.current.set(this.alternativeOption);
      this.alternativeOption = currentOption;
      this.showingAlternative.update((value) => !value);
      return;
    }
    this.switching.set(true);
    this.switchError.set(false);
    try {
      const loaded = await alternative.load();
      this.alternativeOption = this.current();
      this.current.set(loaded);
      this.showingAlternative.set(true);
    } catch {
      this.switchError.set(true);
    } finally {
      this.switching.set(false);
    }
  }

  async copyLink(): Promise<void> {
    if (this.copyResetTimer !== null) {
      clearTimeout(this.copyResetTimer);
      this.copyResetTimer = null;
    }
    try {
      await navigator.clipboard.writeText(this.current().installUrl);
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
