/**
 * Normalización del formulario de programas de fidelización.
 */
import {
  BusinessBranding,
  CreateLoyaltyProgramPayload,
  LoyaltyPassDesignPayload,
  LoyaltyProgram,
  UpdateLoyaltyProgramPayload,
} from '../../../data-access/models';
import {
  normalizeOptionalText,
  normalizeRequiredText,
} from '../../../shared/forms/fleet-form-normalize';
import {
  LOYALTY_CARD_PRESETS,
  LOYALTY_PROGRAM_FORM_FIELDS,
  LoyaltyProgramFormFieldName,
} from '../constants/loyalty-form.constants';

const KONTI_PRESET = LOYALTY_CARD_PRESETS[0];

function normalizeHex(value: string, fallback: string): string {
  const raw = value.trim();
  return /^#[0-9A-Fa-f]{6}$/.test(raw) ? raw.toUpperCase() : fallback;
}

export type LoyaltyProgramFormValue = Record<LoyaltyProgramFormFieldName, string>;

export function loyaltyProgramFormInitialValue(
  program: LoyaltyProgram | null,
  branding?: BusinessBranding | null,
): LoyaltyProgramFormValue {
  const defaultBg = normalizeHex(branding?.primaryColor ?? '', KONTI_PRESET.backgroundColor);
  const defaultLabel = normalizeHex(branding?.accentColor ?? '', KONTI_PRESET.labelColor);
  return {
    name: program?.name ?? '',
    description: program?.description ?? '',
    visitsRequired: program ? String(program.visitsRequired) : '5',
    repeatable: program ? (program.repeatable ? 'true' : 'false') : 'true',
    rewardTitle: program?.rewardTitle ?? '',
    rewardDescription: program?.rewardDescription ?? '',
    stampIcon: program?.passDesign?.stampIcon === 'oil_drop' ? 'oil_drop' : 'check',
    backgroundColor: normalizeHex(program?.passDesign?.backgroundColor ?? '', defaultBg),
    labelColor: normalizeHex(program?.passDesign?.labelColor ?? '', defaultLabel),
    foregroundColor: normalizeHex(
      program?.passDesign?.foregroundColor ?? '',
      KONTI_PRESET.foregroundColor,
    ),
  };
}

export function buildLoyaltyPassDesignPayload(
  value: LoyaltyProgramFormValue,
): LoyaltyPassDesignPayload {
  return {
    stampIcon: value.stampIcon === 'oil_drop' ? 'oil_drop' : 'check',
    backgroundColor: normalizeHex(value.backgroundColor, KONTI_PRESET.backgroundColor),
    labelColor: normalizeHex(value.labelColor, KONTI_PRESET.labelColor),
    foregroundColor: normalizeHex(value.foregroundColor, KONTI_PRESET.foregroundColor),
  };
}

export function buildLoyaltyProgramFieldsPayload(
  value: LoyaltyProgramFormValue,
): CreateLoyaltyProgramPayload {
  const visitsRequired = Number.parseInt(value.visitsRequired, 10);
  return {
    name: normalizeRequiredText(value.name),
    description: normalizeOptionalText(value.description) || undefined,
    visitsRequired: Number.isFinite(visitsRequired) ? visitsRequired : 0,
    repeatable: value.repeatable !== 'false',
    rewardTitle: normalizeRequiredText(value.rewardTitle),
    rewardDescription: normalizeOptionalText(value.rewardDescription) || undefined,
  };
}

export function buildLoyaltyProgramUpdatePayload(
  value: LoyaltyProgramFormValue,
): UpdateLoyaltyProgramPayload {
  const base = buildLoyaltyProgramFieldsPayload(value);
  return {
    name: base.name,
    description: base.description ?? null,
    visitsRequired: base.visitsRequired,
    repeatable: base.repeatable,
    rewardTitle: base.rewardTitle,
    rewardDescription: base.rewardDescription ?? null,
  };
}

export function hasLoyaltyProgramFormChanges(
  initial: LoyaltyProgramFormValue,
  current: LoyaltyProgramFormValue,
): boolean {
  const a = buildLoyaltyProgramFieldsPayload(initial);
  const b = buildLoyaltyProgramFieldsPayload(current);
  const designA = buildLoyaltyPassDesignPayload(initial);
  const designB = buildLoyaltyPassDesignPayload(current);
  if (
    designA.stampIcon !== designB.stampIcon ||
    designA.backgroundColor !== designB.backgroundColor ||
    designA.labelColor !== designB.labelColor ||
    designA.foregroundColor !== designB.foregroundColor
  ) {
    return true;
  }
  return LOYALTY_PROGRAM_FORM_FIELDS.some((key) => {
    if (key === 'visitsRequired') {
      return a.visitsRequired !== b.visitsRequired;
    }
    if (key === 'repeatable') {
      return a.repeatable !== b.repeatable;
    }
    return (
      (a[key as keyof CreateLoyaltyProgramPayload] ?? '') !==
      (b[key as keyof CreateLoyaltyProgramPayload] ?? '')
    );
  });
}
