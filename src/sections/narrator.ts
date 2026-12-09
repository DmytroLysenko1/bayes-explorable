import { Outcome } from '../domain/outcome';
import type { ExplorerState } from '../state/explorerState';
import { CROWD_SIZE } from '../config';
import type { TextBinder } from '../ui/dom';
import { count, oneIn, percent } from '../ui/format';

export class Narrator {
  constructor(
    private readonly state: ExplorerState,
    private readonly binder: TextBinder,
  ) {
    state.parameters.subscribe(() => this.narrate());
  }

  private narrate(): void {
    const scenario = this.state.scenario();
    const counts = scenario.countsAmong(CROWD_SIZE);
    const test = this.state.test();
    this.binder.bindAll({
      'crowd-size': count(CROWD_SIZE),
      'test-name': this.state.isCustomised() ? `${test.name} (змінені параметри)` : test.name,
      condition: test.condition,
      'prevalence-note': test.prevalenceNote,
      prevalence: oneIn(scenario.prevalence),
      sensitivity: percent(scenario.sensitivity),
      specificity: percent(scenario.specificity),
      ppv: percent(scenario.positivePredictiveValue()),
      npv: percent(scenario.negativePredictiveValue()),
      sick: count(counts.sick),
      positives: count(counts.positives),
      ...Object.fromEntries(Outcome.all.map((outcome) => [outcomeBinding(outcome), count(counts.of(outcome))])),
    });
  }
}

export function outcomeBinding(outcome: Outcome): string {
  return `outcome-${outcome.kind}`;
}
