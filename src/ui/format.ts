const LOCALE = 'uk-UA';
const integerFormat = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 });
const PERCENT_DECIMALS_BY_MAGNITUDE: readonly { readonly from: number; readonly decimals: number }[] = [
  { from: 10, decimals: 0 },
  { from: 1, decimals: 1 },
  { from: 0, decimals: 2 },
];

export function percent(probability: number): string {
  const value = probability * 100;
  const rule = PERCENT_DECIMALS_BY_MAGNITUDE.find(({ from }) => value >= from);
  const decimals = rule?.decimals ?? 2;
  return `${new Intl.NumberFormat(LOCALE, { maximumFractionDigits: decimals }).format(value)}%`;
}

export function count(value: number): string {
  return integerFormat.format(value);
}

export function oneIn(probability: number): string {
  if (probability <= 0) {
    return 'жодного';
  }
  if (probability >= 0.1) {
    return percent(probability);
  }
  const denominator = Number((1 / probability).toPrecision(2));
  return `1 з ${count(denominator)}`;
}

export function percentagePoints(difference: number): string {
  return `${integerFormat.format(Math.abs(difference) * 100)} п.п.`;
}
