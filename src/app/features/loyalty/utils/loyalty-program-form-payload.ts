/**
 * Normalización del formulario de programas de fidelización.
 */
import {
  CreateLoyaltyProgramPayload,
  LoyaltyProgram,
  UpdateLoyaltyProgramPayload,
} from '../../../data-access/models';
import {
  normalizeOptionalText,
  normalizeRequiredText,
} from '../../../shared/forms/fleet-form-normalize';
import {
  LOYALTY_PROGRAM_FORM_FIELDS,
  LoyaltyProgramFormFieldName,
} from '../constants/loyalty-form.constants';

export type LoyaltyProgramFormValue = Record<LoyaltyProgramFormFieldName, string>;

export function loyaltyProgramFormInitialValue(
  program: LoyaltyProgram | null,
): LoyaltyProgramFormValue {
  return {
    name: program?.name ?? '',
    description: program?.description ?? '',
    visitsRequired: program ? String(program.visitsRequired) : '5',
    repeatable: program ? (program.repeatable ? 'true' : 'false') : 'true',
    rewardTitle: program?.rewardTitle ?? '',
    rewardDescription: program?.rewardDescription ?? '',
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
