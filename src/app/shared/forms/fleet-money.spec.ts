import { describe, expect, it } from 'vitest';
import { formatMoneyInputDisplay, parseMoneyInput } from './fleet-money';

describe('fleet-money', () => {
  it('parsea solo dígitos y vacíos', () => {
    expect(parseMoneyInput('')).toBeNull();
    expect(parseMoneyInput('$ 45.000')).toBe(45000);
    expect(parseMoneyInput('45.000')).toBe(45000);
    expect(parseMoneyInput('abc')).toBeNull();
    expect(parseMoneyInput('0')).toBe(0);
  });

  it('formatea COP sin decimales', () => {
    expect(formatMoneyInputDisplay(null)).toBe('');
    expect(formatMoneyInputDisplay(45000)).toMatch(/45\.000/);
    expect(formatMoneyInputDisplay(0)).toMatch(/0/);
  });
});
