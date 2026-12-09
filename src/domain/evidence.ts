import { Probability } from './probability';
import type { Random } from './random';

export class Evidence {
  readonly rate: number;

  constructor(rate: number, readonly sampleSize: number) {
    this.rate = Probability.assert(rate, 'rate');
    if (!Number.isInteger(sampleSize) || sampleSize <= 0) {
      throw new RangeError(`sampleSize must be a positive integer, got ${sampleSize}`);
    }
  }

  get successes(): number {
    return Math.round(this.rate * this.sampleSize);
  }

  draw(random: Random): number {
    return random.beta(this.successes + 1, this.sampleSize - this.successes + 1);
  }

  withSampleSize(sampleSize: number): Evidence {
    return new Evidence(this.rate, sampleSize);
  }
}
