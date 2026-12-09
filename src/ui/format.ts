const LOCALE = 'uk-UA';
const integerFormat = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 });
const PERCENT_DECIMALS_BY_MAGNITUDE: readonly { readonly from: number; readonly decimals: number }[] = [
  { from: 10, decimals: 0 },
  { from: 1, decimals: 1 },
  { from: 0, decimals: 2 },
];
const FINEST_PERCENT_DECIMALS = 2;
const FULL_PERCENT = 100;

function percentText(value: number, decimals: number): string {
  return `${new Intl.NumberFormat(LOCALE, { maximumFractionDigits: decimals }).format(value)}%`;
}

export function percent(probability: number): string {
  const value = probability * FULL_PERCENT;
  const distanceFromBound = Math.min(value, FULL_PERCENT - value);
  const decimals =
    PERCENT_DECIMALS_BY_MAGNITUDE.find(({ from }) => distanceFromBound >= from)?.decimals ?? FINEST_PERCENT_DECIMALS;
  const smallestStep = 10 ** -decimals;
  const rounded = Number(value.toFixed(decimals));
  if (probability < 1 && rounded >= FULL_PERCENT) {
    return `> ${percentText(FULL_PERCENT - smallestStep, decimals)}`;
  }
  if (probability > 0 && rounded <= 0) {
    return `< ${percentText(smallestStep, decimals)}`;
  }
  return percentText(value, decimals);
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

const frequencyFormat = new Intl.NumberFormat(LOCALE, { minimumFractionDigits: 1, maximumFractionDigits: 1 });

export function frequency(value: number): string {
  return frequencyFormat.format(value);
}

export type PluralForms = readonly [one: string, few: string, many: string];

export const PEOPLE_GENITIVE: PluralForms = ['людини', 'людей', 'людей'];
export const YEARS_GENITIVE: PluralForms = ['року', 'років', 'років'];
export const PERSONS_NOMINATIVE: PluralForms = ['особа', 'особи', 'осіб'];

function pluralForm(value: number, [one, few, many]: PluralForms): string {
  const lastTwo = value % 100;
  const last = value % 10;
  if (lastTwo >= 11 && lastTwo <= 14) {
    return many;
  }
  if (last === 1) {
    return one;
  }
  if (last >= 2 && last <= 4) {
    return few;
  }
  return many;
}

export function counted(value: number, forms: PluralForms): string {
  return `${count(value)} ${pluralForm(value, forms)}`;
}
