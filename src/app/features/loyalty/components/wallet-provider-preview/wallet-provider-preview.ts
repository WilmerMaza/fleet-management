/**
 * Maqueta estructural de la tarjeta en Google Wallet o Apple Wallet.
 *
 * Replica los campos que arma el API (google-wallet.adapter / apple-pass-
 * builder), no un diseño libre:
 * - Google Loyalty: logo circular + emisor, nombre del programa, "Sellos" y
 *   "Premio", y la imagen principal (1032×812) con los sellos abajo. El color
 *   del texto lo decide Google según el fondo; aquí se simula igual.
 * - Apple storeCard: logo + `logoText`, campo VISITAS arriba a la derecha,
 *   franja (375×144 pt) con los sellos y debajo RECOMPENSA / FALTAN / CLIENTE.
 *
 * La imagen de sellos viene del renderizador real (`stampsUrl`). Ambos pases
 * llevan un QR con la cédula / NIT del cliente (texto visible enmascarado) para
 * escanearlo en cabina; aquí se muestra como marcador.
 */
import { NgTemplateOutlet } from '@angular/common';
import { Component, computed, input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { contrastRatio } from '../../../../core/branding/brand-palette';

export interface LoyaltyCardPreviewModel {
  backgroundColor: string;
  foregroundColor: string;
  stampsUrl: string | null;
  photoUrl: string | null;
  logoUrl: string | null;
  symbolUrl: string | null;
  businessName: string;
  cardTitle: string;
  secondaryText: string;
  rewardTitle: string;
  visits: number;
  visitsRequired: number;
}

@Component({
  selector: 'app-wallet-provider-preview',
  imports: [NgTemplateOutlet, MatIconModule],
  templateUrl: './wallet-provider-preview.html',
  styleUrl: './wallet-provider-preview.scss',
})
export class WalletProviderPreviewComponent {
  readonly provider = input.required<'GOOGLE' | 'APPLE'>();
  readonly model = input.required<LoyaltyCardPreviewModel>();

  /** Google elige blanco o negro según el fondo; no usa `foregroundColor`. */
  readonly googleTextColor = computed(() => {
    const bg = this.model().backgroundColor;
    return contrastRatio('#FFFFFF', bg) >= contrastRatio('#000000', bg) ? '#FFFFFF' : '#1F1F1F';
  });
  readonly googleLogo = computed(() => this.model().symbolUrl ?? this.model().logoUrl);
  /** Google corta el nombre del programa cerca de 20 caracteres. */
  readonly googleTitleCut = computed(() => this.model().cardTitle.length > 20);
  readonly visitsNeeded = computed(() =>
    Math.max(0, this.model().visitsRequired - this.model().visits),
  );
  readonly rewardShort = computed(() => {
    const reward = this.model().rewardTitle || '—';
    return reward.length > 20 ? `${reward.slice(0, 19)}…` : reward;
  });
}
