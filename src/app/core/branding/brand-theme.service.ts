/**
 * Aplica la marca blanca del negocio activo sobre el design system.
 *
 * Colores: escribe las variables `--brand-*` inline en `<html>`; como los
 * tokens SCSS de marca son `var(--brand-*)`, todo el producto (Material
 * incluido) cambia sin recompilar. Sin marca propia se eliminan y rigen los
 * valores KONTI de `styles.scss`.
 *
 * Identidad: expone `identity` (nombre, logo, isotipo) para el shell y el
 * portal, cambia el favicon por el isotipo y `BrandAwareTitle` reemplaza
 * «KONTI» en el título del documento.
 *
 * Sin caché propia: `restoreSession` corre en `provideAppInitializer` y
 * aplica la marca antes del primer render. Antes del login rige KONTI.
 *
 * Relacionados: `brand-palette.ts`, `$brand-theme-defaults` en `_colors.scss`,
 * contrato 27-branding.
 */
import { DOCUMENT, Injectable, computed, inject, signal } from '@angular/core';
import { BusinessBranding } from '../../data-access/models/branding.model';
import {
  BRAND_CSS_VARIABLES,
  BrandColors,
  KONTI_BRAND_COLORS,
  deriveBrandPalette,
  isKontiBrand,
  normalizeHexColor,
} from './brand-palette';

/** Identidad visible de la marca propia; `null` en `identity` = KONTI. */
export interface BrandIdentity {
  name: string;
  logoUrl: string | null;
  symbolUrl: string | null;
}

@Injectable({ providedIn: 'root' })
export class BrandThemeService {
  private readonly document = inject(DOCUMENT);
  private readonly activeSignal = signal<BrandColors | null>(null);
  private readonly identitySignal = signal<BrandIdentity | null>(null);
  private defaultFaviconHref: string | null = null;

  /** Colores de marca propios aplicados; `null` = KONTI. */
  readonly active = this.activeSignal.asReadonly();
  /** Nombre / logo de la marca propia; `null` = KONTI. */
  readonly identity = this.identitySignal.asReadonly();
  readonly isCustom = computed(() => this.identitySignal() !== null);

  /**
   * Marca de una sesión (cabina o portal). `businessName` es el respaldo del
   * nombre visible cuando el negocio no definió uno.
   */
  applyBranding(branding: BusinessBranding | null | undefined, businessName = ''): void {
    if (!branding || branding.isDefault) {
      this.reset();
      return;
    }
    const identity: BrandIdentity = {
      name: branding.displayName?.trim() || businessName.trim() || 'KONTI',
      logoUrl: branding.logoUrl,
      symbolUrl: branding.symbolUrl,
    };
    this.apply(
      {
        primaryColor: branding.primaryColor,
        accentColor: branding.accentColor,
        sidebarColor: branding.sidebarColor,
      },
      identity,
    );
  }

  apply(colors: BrandColors | null, identity: BrandIdentity | null = null): void {
    const valid = this.sanitize(colors);
    if (!valid || (isKontiBrand(valid) && !identity)) {
      this.reset();
      return;
    }
    const root = this.document.documentElement;
    if (isKontiBrand(valid)) {
      this.clearVariables();
    } else {
      const palette = deriveBrandPalette(valid);
      for (const name of BRAND_CSS_VARIABLES) {
        root.style.setProperty(`--brand-${name}`, palette[name]);
      }
    }
    this.activeSignal.set(valid);
    this.identitySignal.set(identity);
    this.setFavicon(identity?.symbolUrl ?? null);
  }

  reset(): void {
    this.clearVariables();
    this.activeSignal.set(null);
    this.identitySignal.set(null);
    this.setFavicon(null);
  }

  private clearVariables(): void {
    const root = this.document.documentElement;
    for (const name of BRAND_CSS_VARIABLES) {
      root.style.removeProperty(`--brand-${name}`);
    }
  }

  private setFavicon(url: string | null): void {
    const link = this.document.querySelector<HTMLLinkElement>('link[rel="icon"]');
    if (!link) return;
    if (this.defaultFaviconHref === null) {
      this.defaultFaviconHref = link.getAttribute('href') ?? '';
    }
    link.setAttribute('href', url ?? this.defaultFaviconHref);
  }

  private sanitize(colors: BrandColors | null): BrandColors | null {
    if (!colors) return null;
    const primaryColor = normalizeHexColor(colors.primaryColor);
    const accentColor = normalizeHexColor(colors.accentColor);
    if (!primaryColor || !accentColor) return null;
    const sidebarColor = normalizeHexColor(colors.sidebarColor) ?? KONTI_BRAND_COLORS.sidebarColor;
    return { primaryColor, accentColor, sidebarColor };
  }
}
