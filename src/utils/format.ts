type MoneyFormatter = {
  format: (value: number) => string;
  symbol: string;
  /** Decimal places the currency uses (JPY 0, USD 2, KWD 3). */
  decimals: number;
};

/** Currencies without minor units, used when the runtime's Intl can't tell us. */
const ZeroDecimal = new Set([
  'BIF', 'CLP', 'DJF', 'GNF', 'ISK', 'JPY', 'KMF', 'KRW', 'PYG', 'RWF', 'UGX', 'VND', 'VUV', 'XAF', 'XOF', 'XPF',
]);
const ThreeDecimal = new Set(['BHD', 'IQD', 'JOD', 'KWD', 'LYD', 'OMR', 'TND']);

const formatters = new Map<string, MoneyFormatter>();

function getFormatter(currency: string, whole = false): MoneyFormatter {
  const key = `${currency}:${whole}`;
  let formatter = formatters.get(key);
  if (formatter) return formatter;

  try {
    const options: Intl.NumberFormatOptions = {
      style: 'currency',
      currency,
      ...(whole ? { maximumFractionDigits: 0, minimumFractionDigits: 0 } : null),
    };
    let intl: Intl.NumberFormat;
    try {
      // Local symbols (₦, ₵, ₹) read better than codes; only one currency is shown at a time,
      // so "$" can't be confused with another dollar. Older runtimes reject narrowSymbol.
      intl = new Intl.NumberFormat(undefined, { ...options, currencyDisplay: 'narrowSymbol' });
    } catch {
      intl = new Intl.NumberFormat(undefined, options);
    }
    const base = whole ? null : intl.resolvedOptions();
    formatter = {
      format: (value) => intl.format(value),
      symbol: intl.formatToParts?.(0).find((p) => p.type === 'currency')?.value ?? currency,
      decimals: base?.maximumFractionDigits ?? fallbackDecimals(currency),
    };
  } catch {
    // The runtime doesn't know this currency: show the ISO code instead of silently using "$".
    const decimals = whole ? 0 : fallbackDecimals(currency);
    const number = new Intl.NumberFormat(undefined, {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    });
    formatter = {
      format: (value) => `${value < 0 ? '-' : ''}${currency} ${number.format(Math.abs(value))}`,
      symbol: currency,
      decimals,
    };
  }
  formatters.set(key, formatter);
  return formatter;
}

function fallbackDecimals(currency: string) {
  if (ZeroDecimal.has(currency)) return 0;
  if (ThreeDecimal.has(currency)) return 3;
  return 2;
}

/**
 * Amounts are stored as integer hundredths ("cents") of the currency unit to avoid floating
 * point drift, whatever the currency. Display then uses the currency's own decimals.
 */
export function formatMoney(cents: number, currency: string, options?: { whole?: boolean }) {
  return getFormatter(currency, options?.whole).format(cents / 100);
}

/** The currency's symbol as the user's locale writes it, e.g. "$", "€", "₦". */
export function currencySymbol(currency: string) {
  return getFormatter(currency).symbol;
}

/** Decimal places users can type for this currency (storage keeps at most 2). */
export function inputDecimals(currency: string) {
  return Math.min(getFormatter(currency).decimals, 2);
}

/**
 * Parses user input like "12.5", "12,50" or "1 200" into cents. Returns null if invalid.
 * `decimals` limits the fraction digits allowed (0 for currencies like JPY).
 */
export function parseAmount(input: string, decimals = 2): number | null {
  const normalized = input.replace(/[\s ']/g, '').replace(',', '.');
  const pattern = decimals > 0 ? new RegExp(`^\\d+(\\.\\d{0,${decimals}})?$`) : /^\d+$/;
  if (!pattern.test(normalized)) return null;
  const cents = Math.round(parseFloat(normalized) * 100);
  return cents > 0 ? cents : null;
}

/** Cents back into an editable string, e.g. 1250 -> "12.50" (or "13" for JPY). */
export function toAmountInput(cents: number, decimals = 2) {
  return (cents / 100).toFixed(decimals);
}

/** Local date as YYYY-MM-DD. */
export function toDateKey(date: Date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function fromDateKey(key: string) {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function addDays(key: string, days: number) {
  const date = fromDateKey(key);
  date.setDate(date.getDate() + days);
  return toDateKey(date);
}

export function formatDayLabel(key: string) {
  const today = toDateKey(new Date());
  if (key === today) return 'Today';
  if (key === addDays(today, -1)) return 'Yesterday';
  const date = fromDateKey(key);
  const sameYear = date.getFullYear() === new Date().getFullYear();
  return date.toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: sameYear ? undefined : 'numeric',
  });
}

/** Month key as YYYY-MM. */
export function toMonthKey(date: Date) {
  return toDateKey(date).slice(0, 7);
}

export function shiftMonth(monthKey: string, delta: number) {
  const [y, m] = monthKey.split('-').map(Number);
  return toMonthKey(new Date(y, m - 1 + delta, 1));
}

export function formatMonthLabel(monthKey: string) {
  const [y, m] = monthKey.split('-').map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
}

export function daysInMonth(monthKey: string) {
  const [y, m] = monthKey.split('-').map(Number);
  return new Date(y, m, 0).getDate();
}

/** Same day-of-month in another month, clamped to that month's length (Jan 31 -> Feb 28). */
export function sameDayInMonth(dateKey: string, monthKey: string) {
  const day = Math.min(Number(dateKey.slice(8, 10)), daysInMonth(monthKey));
  return `${monthKey}-${String(day).padStart(2, '0')}`;
}

/** Monday-based start of the week containing `key`. */
export function startOfWeek(key: string) {
  const date = fromDateKey(key);
  const offset = (date.getDay() + 6) % 7;
  return addDays(key, -offset);
}
