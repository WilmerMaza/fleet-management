/**
 * Panel izquierdo del editor de tarjeta: identidad, colores, sellos y fondo.
 *
 * Presentacional: edita el `FormGroup` del dueño y emite la foto elegida o
 * su retiro; la subida la hace la pestaña Diseño. Secciones plegables con
 * botón `aria-expanded` (todas abiertas al entrar) y pliegue animado con
 * `fleet-motion-collapsible`.
 *
 * El logo NO se sube aquí: es el de Marca del negocio (una sola fuente), así
 * ninguna tarjeta muestra un logo distinto al del tenant.
 */
import { Component, input, output, signal } from '@angular/core';
import {
  FormControl,
  FormGroup,
  NonNullableFormBuilder,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { RouterLink } from '@angular/router';
import { APP_ROUTES } from '../../../../core/navigation/routes';
import { BusinessBranding, LoyaltyStampIcon } from '../../../../data-access/models';
import { FleetColorFieldComponent } from '../../../../shared/forms/fleet-color-field';
import {
  LOYALTY_CARD_PRESETS,
  LOYALTY_FIELD_LIMITS,
  LOYALTY_STAMP_BACKGROUND,
  LOYALTY_WALLET_LIMITS,
} from '../../constants/loyalty-form.constants';
import {
  LoyaltyCardDesignFormValue,
  LoyaltyDesignContrastIssue,
} from '../../utils/loyalty-card-design-payload';
import { StampIconSelectorComponent } from '../stamp-icon-selector/stamp-icon-selector';

const HEX = /^#[0-9A-Fa-f]{6}$/;

export type LoyaltyCardDesignFormGroup = FormGroup<{
  headerText: FormControl<string>;
  organizationName: FormControl<string>;
  secondaryText: FormControl<string>;
  backgroundColor: FormControl<string>;
  stampColor: FormControl<string>;
  stampPendingColor: FormControl<string>;
  foregroundColor: FormControl<string>;
  stampIcon: FormControl<LoyaltyStampIcon>;
}>;

export function createLoyaltyCardDesignForm(
  fb: NonNullableFormBuilder,
  value: LoyaltyCardDesignFormValue,
): LoyaltyCardDesignFormGroup {
  const color = (v: string) => fb.control(v, [Validators.required, Validators.pattern(HEX)]);
  return fb.group({
    headerText: [value.headerText, Validators.maxLength(LOYALTY_FIELD_LIMITS.headerText)],
    organizationName: [
      value.organizationName,
      Validators.maxLength(LOYALTY_FIELD_LIMITS.organizationName),
    ],
    secondaryText: [value.secondaryText, Validators.maxLength(LOYALTY_FIELD_LIMITS.secondaryText)],
    backgroundColor: color(value.backgroundColor),
    stampColor: color(value.stampColor),
    stampPendingColor: color(value.stampPendingColor),
    foregroundColor: color(value.foregroundColor),
    stampIcon: fb.control<LoyaltyStampIcon>(value.stampIcon),
  });
}

type SectionId = 'identity' | 'colors' | 'stamps' | 'background';

@Component({
  selector: 'app-loyalty-card-design-editor',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatProgressSpinnerModule,
    FleetColorFieldComponent,
    StampIconSelectorComponent,
  ],
  templateUrl: './loyalty-card-design-editor.html',
  styleUrl: './loyalty-card-design-editor.scss',
})
export class LoyaltyCardDesignEditorComponent {
  readonly form = input.required<LoyaltyCardDesignFormGroup>();
  readonly branding = input<BusinessBranding | null>(null);
  readonly businessName = input('');
  readonly programName = input('');
  readonly photoUrl = input<string | null>(null);
  readonly backgroundBusy = input(false);
  readonly backgroundError = input<string | null>(null);
  readonly contrastIssues = input<LoyaltyDesignContrastIssue[]>([]);
  readonly disabled = input(false);

  readonly backgroundPicked = output<File>();
  readonly backgroundRemoved = output<void>();
  readonly pendingReset = output<void>();

  readonly limits = LOYALTY_FIELD_LIMITS;
  readonly stampBackground = LOYALTY_STAMP_BACKGROUND;
  readonly walletLimits = LOYALTY_WALLET_LIMITS;
  readonly presets = LOYALTY_CARD_PRESETS;
  readonly brandingPath = APP_ROUTES.settingsBranding;

  private readonly open = signal<Record<SectionId, boolean>>({
    identity: true,
    colors: true,
    stamps: true,
    background: true,
  });

  isOpen(section: SectionId): boolean {
    return this.open()[section];
  }

  toggle(section: SectionId): void {
    this.open.update((state) => ({ ...state, [section]: !state[section] }));
  }

  hasIssue(issue: LoyaltyDesignContrastIssue): boolean {
    return this.contrastIssues().includes(issue);
  }

  applyBrand(): void {
    const branding = this.branding();
    if (!branding) {
      return;
    }
    this.form().patchValue({
      backgroundColor: branding.primaryColor,
      stampColor: branding.accentColor,
      foregroundColor: '#FFFFFF',
    });
    this.form().markAsDirty();
    this.pendingReset.emit();
  }

  applyPreset(id: string): void {
    const preset = this.presets.find((item) => item.id === id);
    if (!preset) {
      return;
    }
    this.form().patchValue({
      stampIcon: preset.stampIcon,
      backgroundColor: preset.backgroundColor,
      stampColor: preset.stampColor,
      foregroundColor: preset.foregroundColor,
    });
    this.form().markAsDirty();
    this.pendingReset.emit();
  }

  onFilePicked(event: Event): void {
    const target = event.target as HTMLInputElement;
    const file = target.files?.[0];
    target.value = '';
    if (file) {
      this.backgroundPicked.emit(file);
    }
  }
}
