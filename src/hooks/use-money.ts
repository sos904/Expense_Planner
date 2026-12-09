import { findCurrency } from '@/constants/currencies';
import { usePreferences } from '@/store/preferences';
import { currencySymbol, formatMoney, inputDecimals, parseAmount, toAmountInput } from '@/utils/format';

/** Money helpers bound to the user's selected currency. */
export function useMoney() {
  const { currency } = usePreferences();
  const decimals = inputDecimals(currency);
  return {
    currency,
    currencyName: findCurrency(currency).name,
    symbol: currencySymbol(currency),
    /** Fraction digits the user may type for this currency. */
    decimals,
    format: (cents: number) => formatMoney(cents, currency),
    /** No decimals, for tight spaces like stats and chart labels. */
    formatWhole: (cents: number) => formatMoney(cents, currency, { whole: true }),
    /** Compact form for axis labels, e.g. "$1.2K". */
    formatCompact: (cents: number) => formatCompact(cents, currency),
    parse: (input: string) => parseAmount(input, decimals),
    toInput: (cents: number) => toAmountInput(cents, decimals),
  };
}

function formatCompact(cents: number, currency: string) {
  const value = cents / 100;
  if (value < 1000) return formatMoney(cents, currency, { whole: true });
  const units: [number, string][] = [
    [1e9, 'B'],
    [1e6, 'M'],
    [1e3, 'K'],
  ];
  const [size, suffix] = units.find(([s]) => value >= s)!;
  const scaled = value / size;
  const text = scaled >= 100 ? scaled.toFixed(0) : scaled.toFixed(1).replace(/\.0$/, '');
  return `${currencySymbol(currency)}${text}${suffix}`;
}
