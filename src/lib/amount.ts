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
