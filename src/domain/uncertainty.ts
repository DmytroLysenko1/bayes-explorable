import type { Evidence } from './evidence';
import type { Random } from './random';
import { Scenario } from './scenario';

export class TestUncertainty {
  constructor(
    readonly sensitivity: Evidence,
    readonly specificity: Evidence,
  ) {}

  plausibleWorlds(prevalence: number, count: number, random: Random): Scenario[] {
    return Array.from(
      { length: count },
      () =>
        new Scenario({
          prevalence,
          sensitivity: this.sensitivity.draw(random),
          specificity: this.specificity.draw(random),
        }),
    );
  }

  withSampleSize(sampleSize: number): TestUncertainty {
    return new TestUncertainty(this.sensitivity.withSampleSize(sampleSize), this.specificity.withSampleSize(sampleSize));
  }
}

export function evenQuantiles(values: readonly number[], count: number): number[] {
  if (values.length === 0) {
    return [];
  }
  const sorted = [...values].sort((a, b) => a - b);
  return Array.from({ length: count }, (_, index) => {
    const position = ((index + 0.5) / count) * (sorted.length - 1);
    const lower = Math.floor(position);
    const upper = Math.min(lower + 1, sorted.length - 1);
    const weight = position - lower;
    return (sorted[lower] as number) * (1 - weight) + (sorted[upper] as number) * weight;
  });
}
