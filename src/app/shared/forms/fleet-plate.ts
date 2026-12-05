/**
 * Máscara y normalización de placa vehicular (Colombia).
 *
 * Formato canónico: exactamente 6 caracteres — 3 letras + 3 alfanuméricos
 * (`ABC123` o `ABC12D`). El modelo guarda sin separadores; la UI muestra
 * guion (`ABC-123`) vía la directiva `fleetPlate`.
 *
 * Relacionados: forms/fleet-plate.directive.ts, features/vehicles.
 */
import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

/** Placa completa válida (alta/edición). */
export const VEHICLE_PLATE_PATTERN = /^[A-Z]{3}[A-Z0-9]{3}$/;

/**
 * Filtra al escribir: posiciones 0–2 solo letras; 3–5 letras/dígitos.
 * Mayúsculas, sin acentos ni separadores, máximo 6.
 */
export function maskVehiclePlateInput(value: string): string {
  const cleaned = String(value ?? '')
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '');

  let out = '';
  for (const ch of cleaned) {
    if (out.length >= 6) {
      break;
    }
    if (out.length < 3) {
      if (/[A-Z]/.test(ch)) {
        out += ch;
      }
      continue;
    }
    if (/[A-Z0-9]/.test(ch)) {
      out += ch;
    }
  }
  return out;
}

/** Normaliza para persistir / comparar (misma regla que la máscara). */
export function normalizeVehiclePlate(value: string): string {
  return maskVehiclePlateInput(value);
}

/** Vista con guion tras las 3 letras (`ABC-12D`). */
export function formatVehiclePlateDisplay(value: string): string {
  const normalized = normalizeVehiclePlate(value);
  if (normalized.length <= 3) {
    return normalized;
  }
  return `${normalized.slice(0, 3)}-${normalized.slice(3)}`;
}

export function isValidVehiclePlate(value: string): boolean {
  return VEHICLE_PLATE_PATTERN.test(normalizeVehiclePlate(value));
}

/** Validador de FormControl: exige placa completa de 6 caracteres. */
export function vehiclePlateValidator(): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const raw = control.value;
    if (raw == null || String(raw).trim() === '') {
      return null; // `Validators.required` cubre vacío
    }
    return isValidVehiclePlate(String(raw)) ? null : { vehiclePlate: true };
  };
}
