import { Outcome } from '../domain/outcome';
import type { ExplorerState } from '../state/explorerState';
import { CROWD_SIZE } from '../config';
import type { TextBinder } from '../ui/dom';
import { count, counted, frequency, oneIn, PEOPLE_GENITIVE, percent } from '../ui/format';
import type { Scenario } from '../domain/scenario';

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
      'test-name': this.state.hasOwnAccuracy() ? `${test.name} (змінені параметри)` : test.name,
      condition: test.condition,
      'prevalence-note': this.state.hasOwnPrevalence() ? OWN_PREVALENCE_NOTE : test.prevalenceNote,
      prevalence: oneIn(scenario.prevalence),
      sensitivity: percent(scenario.sensitivity),
      specificity: percent(scenario.specificity),
      ppv: percent(scenario.positivePredictiveValue()),
      npv: percent(scenario.negativePredictiveValue()),
      sick: count(counts.sick),
      'positives-people': counted(counts.positives, PEOPLE_GENITIVE),
      'positives-majority': Narrator.positivesMajority(scenario),
      ...Object.fromEntries(Outcome.all.map((outcome) => [outcomeBinding(outcome), count(counts.of(outcome))])),
      ...Object.fromEntries(
        Outcome.all.map((outcome) => [frequencyBinding(outcome), frequency(scenario.probabilityOf(outcome) * CROWD_SIZE)]),
      ),
    });
  }

  private static positivesMajority(scenario: Scenario): string {
    const sick = scenario.probabilityOf(Outcome.truePositive);
    const healthy = scenario.probabilityOf(Outcome.falsePositive);
    if (Math.abs(sick - healthy) <= TIE_TOLERANCE * Math.max(sick, healthy)) {
      return 'і хворих та здорових серед них приблизно порівну';
    }
    return healthy > sick ? 'і більшість із них — здорові' : 'і більшість із них справді хворі';
  }
}

const TIE_TOLERANCE = 0.1;
const OWN_PREVALENCE_NOTE = 'Поширеність задали ви — це вже не значення з джерела.';

export function outcomeBinding(outcome: Outcome): string {
  return `outcome-${outcome.kind}`;
}

export function frequencyBinding(outcome: Outcome): string {
  return `frequency-${outcome.kind}`;
}
