import { Outcome, type OutcomeKind } from './outcome';

export class OutcomeCounts {
  private constructor(
    private readonly counts: ReadonlyMap<OutcomeKind, number>,
    readonly total: number,
  ) {}

  static apportion(total: number, probabilityOf: (outcome: Outcome) => number): OutcomeCounts {
    const quotas = Outcome.all.map((outcome) => ({ outcome, quota: probabilityOf(outcome) * total }));
    const counts = new Map(quotas.map(({ outcome, quota }) => [outcome.kind, Math.floor(quota)]));
    const assigned = [...counts.values()].reduce((sum, count) => sum + count, 0);
    const byRemainder = [...quotas].sort((a, b) => (b.quota % 1) - (a.quota % 1));
    byRemainder.slice(0, total - assigned).forEach(({ outcome }) => {
      counts.set(outcome.kind, (counts.get(outcome.kind) ?? 0) + 1);
    });
    return new OutcomeCounts(counts, total);
  }

  of(outcome: Outcome): number {
    return this.counts.get(outcome.kind) ?? 0;
  }

  sum(predicate: (outcome: Outcome) => boolean): number {
    return Outcome.all.filter(predicate).reduce((sum, outcome) => sum + this.of(outcome), 0);
  }

  get sick(): number {
    return this.sum((outcome) => outcome.sick);
  }

  get positives(): number {
    return this.sum((outcome) => outcome.testPositive);
  }
}
