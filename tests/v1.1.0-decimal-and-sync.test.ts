import { describe, expect, it } from 'vitest';
import { addDecimal, isNegativeDecimal, isZeroDecimal } from '@/helpers/decimal';

describe('v1.1.0 — Exact Fixed-Point Decimal Arithmetic (Batch Ledger Precision)', () => {
  it('eliminates IEEE-754 floating-point drift on regulated quantities', () => {
    expect(addDecimal(0.1, 0.2)).toBe(0.3);
    expect(addDecimal('1000.125', '-1000.125')).toBe(0);
    expect(isZeroDecimal(addDecimal('1000.125', '-1000.125'))).toBe(true);
    expect(addDecimal(500.333, -0.333)).toBe(500);
  });

  it('accurately detects negative projected balances at milli-unit precision', () => {
    const projected = addDecimal(10.001, -10.002);
    expect(projected).toBe(-0.001);
    expect(isNegativeDecimal(projected)).toBe(true);
    expect(isNegativeDecimal(0)).toBe(false);
  });
});
