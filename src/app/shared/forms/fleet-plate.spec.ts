import { describe, expect, it } from 'vitest';
import {
  formatVehiclePlateDisplay,
  isValidVehiclePlate,
  maskVehiclePlateInput,
  normalizeVehiclePlate,
  vehiclePlateValidator,
} from './fleet-plate';

describe('fleet-plate', () => {
  it('máscara: solo letras en las 3 primeras y 6 caracteres máx.', () => {
    expect(maskVehiclePlateInput('ab')).toBe('AB');
    expect(maskVehiclePlateInput('ab1')).toBe('AB'); // dígito descartado en letras
    expect(maskVehiclePlateInput('abc12d')).toBe('ABC12D');
    expect(maskVehiclePlateInput('abc-123')).toBe('ABC123');
    expect(maskVehiclePlateInput('abcdefg')).toBe('ABCDEF');
    expect(maskVehiclePlateInput('123')).toBe('');
  });

  it('display con guion', () => {
    expect(formatVehiclePlateDisplay('ABC12')).toBe('ABC-12');
    expect(formatVehiclePlateDisplay('ABC123')).toBe('ABC-123');
  });

  it('valida exactamente 6 caracteres canónicos', () => {
    expect(isValidVehiclePlate('ABC123')).toBe(true);
    expect(isValidVehiclePlate('ABC12D')).toBe(true);
    expect(isValidVehiclePlate('ABC12')).toBe(false);
    expect(isValidVehiclePlate('AB1234')).toBe(false);
    expect(isValidVehiclePlate('')).toBe(false);
  });

  it('validator de form: vacío lo deja a required', () => {
    const v = vehiclePlateValidator();
    expect(v({ value: '' } as never)).toBeNull();
    expect(v({ value: 'ABC12' } as never)).toEqual({ vehiclePlate: true });
    expect(v({ value: 'ABC123' } as never)).toBeNull();
  });

  it('normalize usa la misma máscara', () => {
    expect(normalizeVehiclePlate('abc-12d')).toBe('ABC12D');
  });
});
