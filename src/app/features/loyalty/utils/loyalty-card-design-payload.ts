/**
 * Normalización del borrador de diseño de la tarjeta de fidelización.
 *
 * Colores del editor → contrato del API:
 * - Principal → `backgroundColor`.
 * - Sello completado → `stampColor`.
 * - Sello pendiente → `stampPendingColor` (`null` = derivado del fondo; si el
 *   valor coincide con el derivado se manda `null` para que siga al fondo).
 * - Texto → `foregroundColor` y `labelColor` (Apple distingue valores y
 *   etiquetas; el editor usa un solo color de texto).
 *
 * `derivePendingColor` replica la fórmula del renderizador del API para
 * mostrar el valor automático en el campo.
 */
import {
  BusinessBranding,
  LoyaltyPassDesign,
  LoyaltyPassDesignPayload,
  LoyaltyStampIcon,
} from '../../../data-access/models';
import { contrastRatio, normalizeHexColor } from '../../../core/branding/brand-palette';
import { normalizeOptionalText } from '../../../shared/forms/fleet-form-normalize';
import { LOYALTY_STAMP_ICONS } from '../constants/loyalty-form.constants';

const PLATFORM_BACKGROUND = '#0F5B5B';
const PLATFORM_STAMP = '#19C3B1';
const WHITE = '#FFFFFF';
const INK = '#0F172A';

export interface LoyaltyCardDesignFormValue {
  headerText: string;
  organizationName: string;
  secondaryText: string;
  backgroundColor: string;
  stampColor: string;
  stampPendingColor: string;
  foregroundColor: string;
  stampIcon: LoyaltyStampIcon;
}

function hex(value: string | null | undefined, fallback: string): string {
  return normalizeHexColor(value) ?? fallback;
}

function readableOn(color: string): string {
  return contrastRatio(WHITE, color) >= contrastRatio(INK, color) ? WHITE : INK;
}

function mix(a: string, b: string, weightB: number): string {
  const channel = (color: string, i: number) =>
    Number.parseInt(color.slice(1 + i * 2, 3 + i * 2), 16);
  const out = [0, 1, 2].map((i) =>
    Math.round(channel(a, i) + (channel(b, i) - channel(a, i)) * weightB)
      .toString(16)
      .padStart(2, '0'),
  );
  return `#${out.join('')}`.toUpperCase();
}

/** Tono del sello pendiente cuando el negocio no elige uno (igual que el API). */
export function derivePendingColor(backgroundColor: string): string {
  const bg = hex(backgroundColor, PLATFORM_BACKGROUND);
  return mix(bg, readableOn(bg), 0.3);
}

export function normalizeStampIconValue(value: string | null | undefined): LoyaltyStampIcon {
  return LOYALTY_STAMP_ICONS.find((icon) => icon.id === value)?.id ?? 'circle';
}

export function loyaltyCardDesignInitialValue(
  design: LoyaltyPassDesign | null,
  branding: BusinessBranding | null | undefined,
): LoyaltyCardDesignFormValue {
  const backgroundColor = hex(
    design?.backgroundColor,
    hex(branding?.primaryColor, PLATFORM_BACKGROUND),
  );
  return {
    headerText: design?.headerText ?? '',
    organizationName: design?.organizationName ?? '',
    secondaryText: design?.secondaryText ?? '',
    backgroundColor,
    stampColor: hex(design?.stampColor, hex(branding?.accentColor, PLATFORM_STAMP)),
    stampPendingColor: hex(design?.stampPendingColor, derivePendingColor(backgroundColor)),
    foregroundColor: hex(design?.foregroundColor, WHITE),
    stampIcon: normalizeStampIconValue(design?.stampIcon),
  };
}

export function buildLoyaltyCardDesignPayload(
  value: LoyaltyCardDesignFormValue,
): LoyaltyPassDesignPayload {
  const backgroundColor = hex(value.backgroundColor, PLATFORM_BACKGROUND);
  const foregroundColor = hex(value.foregroundColor, WHITE);
  const pending = normalizeHexColor(value.stampPendingColor);
  return {
    backgroundColor,
    foregroundColor,
    labelColor: foregroundColor,
    stampColor: normalizeHexColor(value.stampColor),
    stampPendingColor: pending && pending !== derivePendingColor(backgroundColor) ? pending : null,
    stampIcon: normalizeStampIconValue(value.stampIcon),
    headerText: normalizeOptionalText(value.headerText) ?? null,
    secondaryText: normalizeOptionalText(value.secondaryText) ?? null,
    organizationName: normalizeOptionalText(value.organizationName) ?? null,
  };
}

export function hasLoyaltyCardDesignChanges(
  initial: LoyaltyCardDesignFormValue,
  current: LoyaltyCardDesignFormValue,
): boolean {
  return (
    JSON.stringify(buildLoyaltyCardDesignPayload(initial)) !==
    JSON.stringify(buildLoyaltyCardDesignPayload(current))
  );
}

export type LoyaltyDesignContrastIssue = 'text' | 'stamp';

/**
 * Avisos de legibilidad. El API corrige el sello si casi no se ve (≥ 2:1),
 * pero el texto lo pinta el proveedor tal cual, así que se advierte < 4,5:1.
 */
export function loyaltyDesignContrastIssues(
  value: LoyaltyCardDesignFormValue,
): LoyaltyDesignContrastIssue[] {
  const bg = normalizeHexColor(value.backgroundColor);
  if (!bg) {
    return [];
  }
  const issues: LoyaltyDesignContrastIssue[] = [];
  const text = normalizeHexColor(value.foregroundColor);
  if (text && contrastRatio(text, bg) < 4.5) {
    issues.push('text');
  }
  const stamp = normalizeHexColor(value.stampColor);
  if (stamp && contrastRatio(stamp, bg) < 2) {
    issues.push('stamp');
  }
  return issues;
}
