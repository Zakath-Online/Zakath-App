/**
 * Normalises a user-typed positive decimal ("1,250.50", " 0025 ") to a decimal string the
 * engine accepts ("1250.50", "25"). Returns undefined when the text is not a valid amount.
 */
export function normalizeAmount(raw: string, maxDecimals = 3): string | undefined {
  const cleaned = raw.replace(/[\s,]/g, '');
  const pattern = new RegExp(`^\\d+(\\.\\d{1,${maxDecimals}})?$`);
  if (!pattern.test(cleaned)) return undefined;
  return cleaned.replace(/^0+(?=\d)/, '');
}

/** Formats a decimal string for display without converting it to a binary float. */
export function formatAmount(amount: string, currency?: string): string {
  const [whole, fraction] = amount.split('.');
  const grouped = (whole ?? '0').replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  const text = fraction ? `${grouped}.${fraction}` : grouped;
  return currency ? `${currency} ${text}` : text;
}

/** Formats a record's value with its unit: grams (`g`) or a currency code. */
export function formatRecordValue(value: string, unit: string): string {
  return unit === 'g' ? `${formatAmount(value)} g` : formatAmount(value, unit);
}

/**
 * Exact decimal arithmetic on non-negative decimal strings, for bookkeeping only (payment
 * totals, projected loan balances). Zakat itself is calculated only by Zakath-Engine.
 */
function scaleOf(...values: string[]): number {
  return Math.max(0, ...values.map((v) => v.split('.')[1]?.length ?? 0));
}

function toScaled(value: string, scale: number): bigint {
  const [whole = '0', fraction = ''] = value.split('.');
  return BigInt(whole + fraction.padEnd(scale, '0'));
}

function fromScaled(value: bigint, scale: number): string {
  const negative = value < 0n;
  const digits = (negative ? -value : value).toString().padStart(scale + 1, '0');
  const whole = digits.slice(0, digits.length - scale);
  const fraction = scale > 0 ? digits.slice(-scale).replace(/0+$/, '') : '';
  return `${negative ? '-' : ''}${whole}${fraction ? `.${fraction}` : ''}`;
}

export function sumAmounts(values: string[]): string {
  const scale = scaleOf(...values);
  return fromScaled(
    values.reduce((total, v) => total + toScaled(v, scale), 0n),
    scale,
  );
}

/** a − b, which may be negative. */
export function subtractAmounts(a: string, b: string): string {
  const scale = scaleOf(a, b);
  return fromScaled(toScaled(a, scale) - toScaled(b, scale), scale);
}

export function multiplyAmount(value: string, times: number): string {
  if (!Number.isInteger(times) || times < 0) throw new RangeError('times must be a whole number');
  const scale = scaleOf(value);
  return fromScaled(toScaled(value, scale) * BigInt(times), scale);
}

export function compareAmounts(a: string, b: string): number {
  const scale = scaleOf(a, b);
  const diff = toScaled(a, scale) - toScaled(b, scale);
  return diff === 0n ? 0 : diff > 0n ? 1 : -1;
}
