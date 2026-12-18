/**
 * Vista previa en vivo de la marca: mini sidebar, botones y estados.
 *
 * Publica la paleta derivada como `--brand-*` en el host; como los tokens
 * SCSS (`$color-primary`, `$color-accent`…) son `var(--brand-*)`, todo lo que
 * hay dentro se repinta sin tocar el tema global hasta que se guarda.
 * No usa componentes Material: sus variables `--mat-sys-*` se resuelven en
 * `:root` y no heredarían la paleta local.
 */
import { Component, computed, input } from '@angular/core';
import {
  KONTI_BRAND_COLORS,
  deriveBrandPalette,
  normalizeHexColor,
} from '../../../../../core/branding/brand-palette';

@Component({
  selector: 'app-brand-preview',
  templateUrl: './brand-preview.html',
  styleUrl: './brand-preview.scss',
  host: {
    role: 'img',
    '[attr.aria-label]': 'ariaLabel()',
    '[style]': 'cssVariables()',
  },
})
export class BrandPreviewComponent {
  readonly name = input<string>('');
  readonly primaryColor = input<string>('');
  readonly accentColor = input<string>('');
  readonly sidebarColor = input<string>('');
  readonly symbolUrl = input<string | null>(null);

  readonly displayName = computed(() => this.name().trim() || 'KONTI');
  readonly initial = computed(() => this.displayName().charAt(0).toLocaleUpperCase('es'));
  readonly isKonti = computed(() => this.displayName() === 'KONTI');

  readonly cssVariables = computed(() => {
    const palette = deriveBrandPalette({
      primaryColor: normalizeHexColor(this.primaryColor()) ?? KONTI_BRAND_COLORS.primaryColor,
      accentColor: normalizeHexColor(this.accentColor()) ?? KONTI_BRAND_COLORS.accentColor,
      sidebarColor: normalizeHexColor(this.sidebarColor()) ?? KONTI_BRAND_COLORS.sidebarColor,
    });
    return Object.fromEntries(
      Object.entries(palette).map(([key, value]) => [`--brand-${key}`, value]),
    );
  });

  readonly ariaLabel = computed(
    () => `Vista previa de la aplicación con la marca ${this.displayName()}`,
  );
}
