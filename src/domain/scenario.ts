import { Outcome } from './outcome';
import { OutcomeCounts } from './outcomeCounts';
import { Probability } from './probability';

export interface ScenarioParameters {
  readonly prevalence: number;
  readonly sensitivity: number;
  readonly specificity: number;
}

export class Scenario implements ScenarioParameters {
  readonly prevalence: number;
  readonly sensitivity: number;
  readonly specificity: number;

  constructor(parameters: ScenarioParameters) {
    this.prevalence = Probability.assert(parameters.prevalence, 'prevalence');
    this.sensitivity = Probability.assert(parameters.sensitivity, 'sensitivity');
    this.specificity = Probability.assert(parameters.specificity, 'specificity');
  }

  probabilityOf(outcome: Outcome): number {
    const conditionShare = outcome.sick ? this.prevalence : 1 - this.prevalence;
    const correctRate = outcome.sick ? this.sensitivity : this.specificity;
    return conditionShare * (outcome.correct ? correctRate : 1 - correctRate);
  }

  positivePredictiveValue(): number {
    return this.shareOf(Outcome.truePositive, Outcome.falsePositive);
  }

  negativePredictiveValue(): number {
    return this.shareOf(Outcome.trueNegative, Outcome.falseNegative);
  }

  posteriorAfter(testPositive: boolean): number {
    return testPositive ? this.positivePredictiveValue() : 1 - this.negativePredictiveValue();
  }

  afterResult(testPositive: boolean): Scenario {
    return this.with({ prevalence: this.posteriorAfter(testPositive) });
  }

  with(changes: Partial<ScenarioParameters>): Scenario {
    return new Scenario({ ...this, ...changes });
  }

  countsAmong(population: number): OutcomeCounts {
    return OutcomeCounts.apportion(population, (outcome) => this.probabilityOf(outcome));
  }

  private shareOf(hit: Outcome, miss: Outcome): number {
    const hitProbability = this.probabilityOf(hit);
    return Probability.share(hitProbability, hitProbability + this.probabilityOf(miss));
  }
}
