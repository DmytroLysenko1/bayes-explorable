import { Outcome } from './outcome';
import type { OutcomeCounts } from './outcomeCounts';
import type { Random } from './random';

export interface Person {
  readonly id: number;
  readonly outcome: Outcome;
}

export class Crowd {
  private readonly bySicknessRank: readonly number[];
  private readonly testRank: readonly number[];

  constructor(readonly size: number, random: Random) {
    this.bySicknessRank = random.permutation(size);
    this.testRank = random.permutation(size);
  }

  classify(counts: OutcomeCounts): Person[] {
    if (counts.total !== this.size) {
      throw new RangeError(`counts cover ${counts.total} people, crowd has ${this.size}`);
    }
    const sickIds = this.bySicknessRank.slice(0, counts.sick);
    const healthyIds = this.bySicknessRank.slice(counts.sick);
    return [
      ...this.split(sickIds, counts.of(Outcome.truePositive), true),
      ...this.split(healthyIds, counts.of(Outcome.falsePositive), false),
    ].sort((a, b) => a.id - b.id);
  }

  private split(ids: readonly number[], positives: number, sick: boolean): Person[] {
    return [...ids]
      .sort((a, b) => this.rankOf(a) - this.rankOf(b))
      .map((id, index) => ({ id, outcome: Outcome.classify(sick, index < positives) }));
  }

  private rankOf(id: number): number {
    return this.testRank[id] ?? 0;
  }
}
