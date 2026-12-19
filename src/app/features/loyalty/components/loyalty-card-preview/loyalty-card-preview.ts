/**
 * Panel de vista previa del diseño de tarjeta.
 *
 * Tres modos: conceptual (resumen de marca), Google Wallet y Apple Wallet
 * (estructura real de cada pase). Los sellos siempre vienen del renderizador
 * del API sobre el borrador sin guardar, con el lienzo de cada proveedor;
 * las visitas de muestra solo cambian la vista, nunca datos reales.
 */
import { Component, computed, inject, input, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { LoyaltyPassPreviewRequest } from '../../../../data-access/models';
import { FleetIntegerDirective } from '../../../../shared/forms/fleet-integer.directive';
import { LOYALTY_PREVIEW_SAMPLES } from '../../constants/loyalty-form.constants';
import { LoyaltyPreviewService } from '../../services/loyalty-preview.service';
import {
  LoyaltyCardDesignFormValue,
  buildLoyaltyCardDesignPayload,
} from '../../utils/loyalty-card-design-payload';
import {
  LoyaltyCardPreviewModel,
  WalletProviderPreviewComponent,
} from '../wallet-provider-preview/wallet-provider-preview';

type PreviewMode = 'CONCEPT' | 'GOOGLE' | 'APPLE';

const MODES: readonly { id: PreviewMode; label: string; icon: string }[] = [
  { id: 'CONCEPT', label: 'Conceptual', icon: 'visibility' },
  { id: 'GOOGLE', label: 'Google Wallet', icon: 'android' },
  { id: 'APPLE', label: 'Apple Wallet', icon: 'phone_iphone' },
];

const MODE_NOTE: Record<PreviewMode, string> = {
  CONCEPT:
    'Resumen de tu marca. En el teléfono cada Wallet ordena los datos a su manera: revisa también Google y Apple.',
  GOOGLE:
    'Estructura de Google Wallet. Google elige la tipografía y el color del texto según el fondo.',
  APPLE:
    'Estructura de Apple Wallet. El tamaño final depende del iPhone; los sellos van en la franja central.',
};

@Component({
  selector: 'app-loyalty-card-preview',
  imports: [
    ReactiveFormsModule,
    MatFormFieldModule,
    MatInputModule,
    MatIconModule,
    FleetIntegerDirective,
    WalletProviderPreviewComponent,
  ],
  templateUrl: './loyalty-card-preview.html',
  styleUrl: './loyalty-card-preview.scss',
  providers: [LoyaltyPreviewService],
})
export class LoyaltyCardPreviewComponent {
  private readonly previews = inject(LoyaltyPreviewService);

  readonly programId = input.required<string>();
  readonly design = input.required<LoyaltyCardDesignFormValue>();
  readonly programName = input.required<string>();
  readonly rewardTitle = input<string>('');
  readonly visitsRequired = input.required<number>();
  readonly businessName = input.required<string>();
  readonly logoUrl = input<string | null>(null);
  readonly symbolUrl = input<string | null>(null);
  readonly photoUrl = input<string | null>(null);

  readonly modes = MODES;
  readonly mode = signal<PreviewMode>('CONCEPT');
  readonly modeNote = computed(() => MODE_NOTE[this.mode()]);

  readonly customVisits = new FormControl<number | null>(null);
  private readonly customValue = toSignal(this.customVisits.valueChanges, { initialValue: null });
  readonly sampleVisits = signal(3);

  readonly samples = computed(() =>
    LOYALTY_PREVIEW_SAMPLES.filter((n) => n <= this.visitsRequired()),
  );
  readonly visits = computed(() => {
    const custom = this.customValue();
    const raw = custom ?? this.sampleVisits();
    return Math.max(0, Math.min(this.visitsRequired(), raw));
  });
  readonly customOutOfRange = computed(() => {
    const custom = this.customValue();
    return custom !== null && custom > this.visitsRequired();
  });

  private readonly request = computed<LoyaltyPassPreviewRequest>(() => {
    const payload = buildLoyaltyCardDesignPayload(this.design());
    return {
      backgroundColor: payload.backgroundColor,
      foregroundColor: payload.foregroundColor,
      stampColor: payload.stampColor,
      stampPendingColor: payload.stampPendingColor,
      stampIcon: payload.stampIcon,
      visitsInCycle: this.visits(),
      visitsRequired: this.visitsRequired(),
      canvas: this.mode() === 'APPLE' ? 'appleStrip' : 'googleHero',
      withBackground: Boolean(this.photoUrl()),
    };
  });

  readonly stamps = this.previews.watch(
    computed(() => this.programId()),
    this.request,
  );

  readonly model = computed<LoyaltyCardPreviewModel>(() => {
    const design = buildLoyaltyCardDesignPayload(this.design());
    return {
      backgroundColor: design.backgroundColor,
      foregroundColor: design.foregroundColor,
      stampsUrl: this.stamps().url,
      photoUrl: this.photoUrl(),
      logoUrl: this.logoUrl(),
      symbolUrl: this.symbolUrl(),
      businessName: design.organizationName ?? this.businessName(),
      cardTitle: design.headerText ?? this.programName(),
      secondaryText: design.secondaryText ?? '',
      rewardTitle: this.rewardTitle(),
      visits: this.visits(),
      visitsRequired: this.visitsRequired(),
    };
  });

  setMode(mode: PreviewMode): void {
    this.mode.set(mode);
  }

  pickSample(visits: number): void {
    this.customVisits.setValue(null);
    this.sampleVisits.set(visits);
  }

  isSampleActive(visits: number): boolean {
    return this.customValue() === null && this.sampleVisits() === visits;
  }
}
