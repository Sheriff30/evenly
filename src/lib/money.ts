/** The currencies a group can choose from, the most used first. */
export const CURRENCIES = [
  'USD',
  'EUR',
  'GBP',
  'EGP',
  'SAR',
  'AED',
  'KWD',
  'MAD',
  'TRY',
  'INR',
  'JPY',
  'CAD',
  'AUD',
  'BRL',
  'ZAR',
];

const digitsOf = (currency: string) =>
  new Intl.NumberFormat('en', { style: 'currency', currency }).resolvedOptions().maximumFractionDigits ?? 2;

/** `1250` in EUR as "€12.50". Amounts are whole numbers of the currency's smallest unit. */
export const formatMoney = (amount: number, currency: string, language: string) => {
  const digits = digitsOf(currency);
  return new Intl.NumberFormat(language, {
    style: 'currency',
    currency,
    currencyDisplay: 'narrowSymbol',
    minimumFractionDigits: amount % 10 ** digits ? digits : 0,
  }).format(amount / 10 ** digits);
};

/** What someone typed, "12.5" or "١٢٫٥", in the smallest unit; null when it isn't an amount. */
export const parseMoney = (text: string, currency: string): number | null => {
  const plain = text
    .trim()
    .replace(/[٠-٩]/g, (digit) => String(digit.charCodeAt(0) - 0x0660))
    .replace(/[٬\s]/g, '')
    .replace('٫', '.')
    // A comma before one or two last digits is a decimal one; any other separates thousands.
    .replace(/,(\d{1,2})$/, '.$1')
    .replaceAll(',', '');
  if (!/^\d+(\.\d*)?$|^\.\d+$/.test(plain)) return null;
  return Math.round(Number(plain) * 10 ** digitsOf(currency));
};

/** An amount as it is typed: `1250` in EUR as "12.50". */
export const typedMoney = (amount: number, currency: string) =>
  (amount / 10 ** digitsOf(currency)).toFixed(digitsOf(currency));

/** Splits an amount by weight, to the last cent: whoever the rounding left furthest behind gets the odd ones. */
export const divide = (amount: number, weights: readonly number[]): number[] => {
  const whole = weights.reduce((sum, weight) => sum + weight, 0);
  if (!whole) return weights.map(() => 0);
  const exact = weights.map((weight) => (amount * weight) / whole);
  const parts = exact.map(Math.floor);
  const left = amount - parts.reduce((sum, part) => sum + part, 0);
  const order = exact
    .map((value, index) => ({ index, lost: value - Math.floor(value) }))
    .sort((a, b) => b.lost - a.lost || a.index - b.index);
  for (const { index } of order.slice(0, left)) parts[index] = (parts[index] ?? 0) + 1;
  return parts;
};
