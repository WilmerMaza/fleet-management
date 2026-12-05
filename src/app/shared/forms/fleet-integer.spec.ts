import { describe, expect, it } from 'vitest';
import { formatIntegerInputDisplay, parseIntegerInput } from './fleet-integer';

describe('fleet-integer', () => {
  it('parsea solo dígitos y vacíos', () => {
    expect(parseIntegerInput('')).toBeNull();
    expect(parseIntegerInput('45.000')).toBe(45000);
    expect(parseIntegerInput('85430')).toBe(85430);
    expect(parseIntegerInput('abc')).toBeNull();
    expect(parseIntegerInput('0')).toBe(0);
  });

  it('formatea miles es-CO sin moneda', () => {
    expect(formatIntegerInputDisplay(null)).toBe('');
    expect(formatIntegerInputDisplay(45000)).toBe('45.000');
    expect(formatIntegerInputDisplay(0)).toBe('0');
  });
});
