/**
 * Derivación de la paleta de marca blanca a partir de dos colores base.
 *
 * El negocio solo elige `primaryColor` y `accentColor`; aquí se calculan los
 * tonos que consume el design system (pressed, bright, soft, overlay…) como
 * valores de las variables CSS `--brand-*`.
 *
 * Funciones puras (sin DOM) para poder validarlas y reutilizarlas en el
 * formulario de parametrización. Las claves de `BrandCssVariables` deben
 * coincidir con `$brand-theme-defaults` en `src/styles/_colors.scss`.
 *
 * Relacionados: `BrandThemeService`, docs/white-label/01-analisis-marca-blanca.md.
 */

export interface BrandColors {
  primaryColor: string;
  accentColor: string;
  sidebarColor?: string | null;
}

export const BRAND_CSS_VARIABLES = [
  'primary',
  'primary-pressed',
  'primary-bright',
  'primary-soft',
  'primary-overlay',
  'accent',
  'accent-pressed',
  'accent-soft',
  'nav',
  'nav-hover',
] as const;

export type BrandCssVariable = (typeof BRAND_CSS_VARIABLES)[number];
export type BrandCssVariables = Record<BrandCssVariable, string>;

export const KONTI_BRAND_COLORS = {
  primaryColor: '#0F5B5B',
  accentColor: '#19C3B1',
  sidebarColor: '#0F172A',
} as const;

/** Tinta del design system (`$color-ink`): texto sobre el acento. */
export const BRAND_INK = '#0F172A';
export const BRAND_ON_PRIMARY = '#FFFFFF';

/** WCAG AA texto normal. */
export const BRAND_MIN_CONTRAST = 4.5;

interface Rgb {
  r: number;
  g: number;
  b: number;
}

const HEX_PATTERN = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i;

/** `#abc`, `abc`, `#AABBCC` → `#AABBCC`; inválido → `null`. */
export function normalizeHexColor(value: string | null | undefined): string | null {
  const match = HEX_PATTERN.exec((value ?? '').trim());
  if (!match) return null;
  const raw = match[1];
  const full =
    raw.length === 3
      ? raw
          .split('')
          .map((c) => c + c)
          .join('')
      : raw;
  return `#${full.toUpperCase()}`;
}

function toRgb(hex: string): Rgb {
  const normalized = normalizeHexColor(hex);
  if (!normalized) throw new Error(`Color hex inválido: ${hex}`);
  const n = parseInt(normalized.slice(1), 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}

function toHex({ r, g, b }: Rgb): string {
  const part = (v: number) =>
    Math.round(Math.min(255, Math.max(0, v)))
      .toString(16)
      .padStart(2, '0');
  return `#${part(r)}${part(g)}${part(b)}`.toUpperCase();
}

function rgbToHsl({ r, g, b }: Rgb): { h: number; s: number; l: number } {
  const [rn, gn, bn] = [r / 255, g / 255, b / 255];
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  if (max === min) return { h: 0, s: 0, l };
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h: number;
  if (max === rn) h = (gn - bn) / d + (gn < bn ? 6 : 0);
  else if (max === gn) h = (bn - rn) / d + 2;
  else h = (rn - gn) / d + 4;
  return { h: h / 6, s, l };
}

function hslToRgb(h: number, s: number, l: number): Rgb {
  if (s === 0) return { r: l * 255, g: l * 255, b: l * 255 };
  const hue = (p: number, q: number, t: number) => {
    const tt = t < 0 ? t + 1 : t > 1 ? t - 1 : t;
    if (tt < 1 / 6) return p + (q - p) * 6 * tt;
    if (tt < 1 / 2) return q;
    if (tt < 2 / 3) return p + (q - p) * (2 / 3 - tt) * 6;
    return p;
  };
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  return {
    r: hue(p, q, h + 1 / 3) * 255,
    g: hue(p, q, h) * 255,
    b: hue(p, q, h - 1 / 3) * 255,
  };
}

/** Desplaza la luminosidad HSL (`delta` en 0–1, negativo oscurece). */
function shiftLightness(hex: string, delta: number): string {
  const { h, s, l } = rgbToHsl(toRgb(hex));
  return toHex(hslToRgb(h, s, Math.min(1, Math.max(0, l + delta))));
}

/** Mezcla con blanco: `weight` = proporción del color original (0–1). */
function tint(hex: string, weight: number): string {
  const { r, g, b } = toRgb(hex);
  const mix = (c: number) => c * weight + 255 * (1 - weight);
  return toHex({ r: mix(r), g: mix(g), b: mix(b) });
}

function alpha(hex: string, a: number): string {
  const { r, g, b } = toRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${a})`;
}

function relativeLuminance(hex: string): number {
  const channel = (v: number) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  const { r, g, b } = toRgb(hex);
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

/** Relación de contraste WCAG 2.x (1–21). */
export function contrastRatio(a: string, b: string): number {
  const [hi, lo] = [relativeLuminance(a), relativeLuminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

export type BrandContrastIssue =
  'PRIMARY_LOW_CONTRAST' | 'ACCENT_LOW_CONTRAST' | 'SIDEBAR_LOW_CONTRAST';

/**
 * Los botones primarios y la barra lateral llevan texto blanco; el acento
 * lleva texto en tinta (`$color-text-on-accent`). Todos deben cumplir AA.
 */
export function brandContrastIssues(colors: BrandColors): BrandContrastIssue[] {
  const issues: BrandContrastIssue[] = [];
  if (contrastRatio(colors.primaryColor, BRAND_ON_PRIMARY) < BRAND_MIN_CONTRAST) {
    issues.push('PRIMARY_LOW_CONTRAST');
  }
  if (contrastRatio(colors.accentColor, BRAND_INK) < BRAND_MIN_CONTRAST) {
    issues.push('ACCENT_LOW_CONTRAST');
  }
  const sidebar = colors.sidebarColor ?? KONTI_BRAND_COLORS.sidebarColor;
  if (contrastRatio(sidebar, BRAND_ON_PRIMARY) < BRAND_MIN_CONTRAST) {
    issues.push('SIDEBAR_LOW_CONTRAST');
  }
  return issues;
}

export function isKontiBrand(colors: BrandColors): boolean {
  const sidebar = normalizeHexColor(colors.sidebarColor) ?? KONTI_BRAND_COLORS.sidebarColor;
  return (
    normalizeHexColor(colors.primaryColor) === KONTI_BRAND_COLORS.primaryColor &&
    normalizeHexColor(colors.accentColor) === KONTI_BRAND_COLORS.accentColor &&
    sidebar === KONTI_BRAND_COLORS.sidebarColor
  );
}

/** Valores de `--brand-*` para un juego de colores base válidos. */
export function deriveBrandPalette(colors: BrandColors): BrandCssVariables {
  const primary = toHex(toRgb(colors.primaryColor));
  const accent = toHex(toRgb(colors.accentColor));
  const sidebar = toHex(toRgb(colors.sidebarColor ?? KONTI_BRAND_COLORS.sidebarColor));
  return {
    primary,
    'primary-pressed': shiftLightness(primary, -0.06),
    'primary-bright': shiftLightness(primary, 0.08),
    'primary-soft': tint(primary, 0.14),
    'primary-overlay': alpha(primary, 0.1),
    accent,
    'accent-pressed': shiftLightness(accent, -0.05),
    'accent-soft': alpha(accent, 0.14),
    nav: sidebar,
    'nav-hover': alpha(accent, 0.12),
  };
}
