/**
 * Validadores reutilizables de formularios KONTI.
 *
 * Validan sobre el valor ya normalizado (mismo criterio que
 * `fleet-form-normalize`), para que "   " no pase como texto válido y el
 * mensaje de error coincida con lo que se va a persistir.
 */
import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';
import { normalizeRequiredText } from './fleet-form-normalize';

/** Texto obligatorio con longitud mínima tras colapsar espacios. */
export function requiredTrimmed(min = 1): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const cleaned = normalizeRequiredText(String(control.value ?? ''));
    if (!cleaned) {
      return { required: true };
    }
    return cleaned.length >= min
      ? null
      : { minlength: { requiredLength: min, actualLength: cleaned.length } };
  };
}

/** Longitud mínima solo cuando hay valor (p. ej. contraseña opcional en edición). */
export function optionalMinLength(min: number): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const value = String(control.value ?? '');
    if (!value) {
      return null;
    }
    return value.length >= min
      ? null
      : { minlength: { requiredLength: min, actualLength: value.length } };
  };
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/**
 * Correo con dominio y TLD (`Validators.email` acepta `ana@taller`, que el
 * API rechaza). Vacío lo resuelve `Validators.required`.
 */
export function emailWithDomain(): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const value = String(control.value ?? '').trim();
    if (!value) {
      return null;
    }
    return EMAIL_PATTERN.test(value) ? null : { email: true };
  };
}
