/**
 * Exact fixed-point decimal arithmetic (3 decimal places / milli-units via BigInt)
 * Eliminates IEEE-754 floating-point drift in regulated pharmaceutical inventory quantities.
 */

const SCALE = 1000n;

export function toMilliUnits(value: number | string): bigint {
  const str = typeof value === 'number' ? value.toFixed(3) : value.trim();
  const negative = str.startsWith('-');
  const unsigned = negative ? str.slice(1) : str;
  const [intPartRaw = '0', fracPartRaw = ''] = unsigned.split('.');
  const intPart = BigInt(intPartRaw || '0');
  const fracPadded = (fracPartRaw + '000').slice(0, 3);
  const fracPart = BigInt(fracPadded);
  const total = intPart * SCALE + fracPart;
  return negative ? -total : total;
}

export function fromMilliUnits(milli: bigint): number {
  return Number(milli) / 1000;
}

export function addDecimal(a: number | string, b: number | string): number {
  return fromMilliUnits(toMilliUnits(a) + toMilliUnits(b));
}

export function isNegativeDecimal(value: number | string): boolean {
  return toMilliUnits(value) < 0n;
}

export function isZeroDecimal(value: number | string): boolean {
  return toMilliUnits(value) === 0n;
}
