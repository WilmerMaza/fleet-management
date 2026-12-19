/**
 * Normalización de reglas y recompensa de un programa de fidelización.
 *
 * Alta: un solo formulario (reglas + recompensa). Detalle: cada pestaña
 * guarda solo sus campos con PATCH, así un cambio de recompensa no reenvía
 * las visitas requeridas ni al revés.
 *
 * Relacionados: loyalty-card-design-payload.ts, formularios-fleet.mdc.
 */
import {
  CreateLoyaltyProgramPayload,
  LoyaltyProgram,
  UpdateLoyaltyProgramPayload,
} from '../../../data-access/models';
import {
  normalizeNonNegativeInt,
  normalizeOptionalText,
  normalizeRequiredText,
} from '../../../shared/forms/fleet-form-normalize';

export interface LoyaltyRulesFormValue {
  name: string;
  description: string;
  visitsRequired: number | null;
  repeatable: boolean;
}

export interface LoyaltyRewardFormValue {
  rewardTitle: string;
  rewardDescription: string;
}

export type LoyaltyProgramFormValue = LoyaltyRulesFormValue & LoyaltyRewardFormValue;

export function loyaltyRulesFormInitialValue(
  program: LoyaltyProgram | null,
): LoyaltyRulesFormValue {
  return {
    name: program?.name ?? '',
    description: program?.description ?? '',
    visitsRequired: program?.visitsRequired ?? 5,
    repeatable: program?.repeatable ?? true,
  };
}

export function loyaltyRewardFormInitialValue(
  program: LoyaltyProgram | null,
): LoyaltyRewardFormValue {
  return {
    rewardTitle: program?.rewardTitle ?? '',
    rewardDescription: program?.rewardDescription ?? '',
  };
}

export function loyaltyProgramFormInitialValue(): LoyaltyProgramFormValue {
  return { ...loyaltyRulesFormInitialValue(null), ...loyaltyRewardFormInitialValue(null) };
}

export function buildLoyaltyRulesPayload(value: LoyaltyRulesFormValue) {
  return {
    name: normalizeRequiredText(value.name),
    description: normalizeOptionalText(value.description) ?? null,
    visitsRequired: normalizeNonNegativeInt(value.visitsRequired),
    repeatable: value.repeatable,
  } satisfies UpdateLoyaltyProgramPayload;
}

export function buildLoyaltyRewardPayload(value: LoyaltyRewardFormValue) {
  return {
    rewardTitle: normalizeRequiredText(value.rewardTitle),
    rewardDescription: normalizeOptionalText(value.rewardDescription) ?? null,
  } satisfies UpdateLoyaltyProgramPayload;
}

export function buildLoyaltyProgramFieldsPayload(
  value: LoyaltyProgramFormValue,
): CreateLoyaltyProgramPayload {
  const rules = buildLoyaltyRulesPayload(value);
  const reward = buildLoyaltyRewardPayload(value);
  return {
    name: rules.name,
    description: rules.description ?? undefined,
    visitsRequired: rules.visitsRequired,
    repeatable: rules.repeatable,
    rewardTitle: reward.rewardTitle,
    rewardDescription: reward.rewardDescription ?? undefined,
  };
}

function sameJson(a: unknown, b: unknown): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

export function hasLoyaltyRulesChanges(
  initial: LoyaltyRulesFormValue,
  current: LoyaltyRulesFormValue,
): boolean {
  return !sameJson(buildLoyaltyRulesPayload(initial), buildLoyaltyRulesPayload(current));
}

export function hasLoyaltyRewardChanges(
  initial: LoyaltyRewardFormValue,
  current: LoyaltyRewardFormValue,
): boolean {
  return !sameJson(buildLoyaltyRewardPayload(initial), buildLoyaltyRewardPayload(current));
}

export function hasLoyaltyProgramFormChanges(
  initial: LoyaltyProgramFormValue,
  current: LoyaltyProgramFormValue,
): boolean {
  return hasLoyaltyRulesChanges(initial, current) || hasLoyaltyRewardChanges(initial, current);
}
