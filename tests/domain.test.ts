import { describe, expect, it } from 'vitest';
import { Crowd } from '../src/domain/crowd';
import { Evidence } from '../src/domain/evidence';
import { Outcome } from '../src/domain/outcome';
import { Random } from '../src/domain/random';
import { Scenario } from '../src/domain/scenario';
import { evenQuantiles, TestUncertainty } from '../src/domain/uncertainty';

const rareDisease = new Scenario({ prevalence: 0.001, sensitivity: 0.99, specificity: 0.99 });

describe('Scenario', () => {
  it('gives the textbook positive predictive value for a rare disease', () => {
    expect(rareDisease.positivePredictiveValue()).toBeCloseTo(0.0902, 4);
  });

  it('keeps outcome probabilities summing to one', () => {
    const total = Outcome.all.reduce((sum, outcome) => sum + rareDisease.probabilityOf(outcome), 0);
    expect(total).toBeCloseTo(1, 12);
  });

  it('uses the posterior as the next prior after a second positive test', () => {
    const afterTwo = rareDisease.afterResult(true).afterResult(true);
    expect(afterTwo.prevalence).toBeCloseTo(0.9075, 4);
  });

  it('lowers the probability after a negative result', () => {
    expect(rareDisease.posteriorAfter(false)).toBeLessThan(rareDisease.prevalence);
  });

  it('returns zero predictive value when nobody can test positive', () => {
    const silent = new Scenario({ prevalence: 0, sensitivity: 0.9, specificity: 1 });
    expect(silent.positivePredictiveValue()).toBe(0);
  });

  it.each([-0.1, 1.1, Number.NaN])('rejects parameter %s', (value) => {
    expect(() => rareDisease.with({ sensitivity: value })).toThrow(RangeError);
  });
});

describe('OutcomeCounts', () => {
  it('apportions a crowd of 1000 without losing anybody', () => {
    const counts = rareDisease.countsAmong(1000);
    expect(Outcome.all.map((outcome) => counts.of(outcome))).toEqual([1, 10, 0, 989]);
    expect(counts.positives).toBe(11);
  });

  it.each([0, 0.003, 0.5, 1])('always sums to the population at prevalence %s', (prevalence) => {
    const counts = rareDisease.with({ prevalence }).countsAmong(1000);
    expect(counts.sum(() => true)).toBe(1000);
  });
});

describe('Crowd', () => {
  it('assigns exactly the apportioned outcomes', () => {
    const crowd = new Crowd(1000, new Random(7));
    const counts = rareDisease.with({ prevalence: 0.2 }).countsAmong(1000);
    const people = crowd.classify(counts);
    Outcome.all.forEach((outcome) => {
      expect(people.filter((person) => person.outcome === outcome)).toHaveLength(counts.of(outcome));
    });
  });

  it('keeps sick people sick when only the specificity changes', () => {
    const crowd = new Crowd(1000, new Random(7));
    const sickBefore = crowd.classify(rareDisease.with({ prevalence: 0.1 }).countsAmong(1000)).filter((p) => p.outcome.sick);
    const sickAfter = crowd.classify(rareDisease.with({ prevalence: 0.1, specificity: 0.5 }).countsAmong(1000)).filter((p) => p.outcome.sick);
    expect(sickAfter.map((p) => p.id)).toEqual(sickBefore.map((p) => p.id));
  });

  it('rejects counts for a different population size', () => {
    expect(() => new Crowd(100, new Random(1)).classify(rareDisease.countsAmong(1000))).toThrow(RangeError);
  });
});

describe('Random', () => {
  it('is reproducible for the same seed', () => {
    const first = new Random(42);
    const second = new Random(42);
    expect([first.next(), first.next()]).toEqual([second.next(), second.next()]);
  });

  it('draws beta samples with the expected mean', () => {
    const random = new Random(3);
    const draws = Array.from({ length: 20000 }, () => random.beta(3, 7));
    const mean = draws.reduce((sum, value) => sum + value, 0) / draws.length;
    expect(mean).toBeCloseTo(0.3, 2);
  });
});

describe('TestUncertainty', () => {
  it('narrows the spread of predictive values as the study grows', () => {
    const uncertainty = new TestUncertainty(new Evidence(0.9, 50), new Evidence(0.95, 50));
    const spread = (sample: TestUncertainty) => {
      const values = sample.plausibleWorlds(0.05, 2000, new Random(11)).map((world) => world.positivePredictiveValue());
      const [low, high] = [evenQuantiles(values, 20)[0] as number, evenQuantiles(values, 20)[19] as number];
      return high - low;
    };
    expect(spread(uncertainty.withSampleSize(50000))).toBeLessThan(spread(uncertainty) / 5);
  });

  it('returns evenly spaced quantiles of a known sample', () => {
    expect(evenQuantiles([0, 1, 2, 3, 4], 2)).toEqual([1, 3]);
  });

  it('rejects a study without participants', () => {
    expect(() => new Evidence(0.5, 0)).toThrow(RangeError);
  });
});
