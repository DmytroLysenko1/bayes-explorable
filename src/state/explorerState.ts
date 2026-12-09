import type { Catalog, TestProfile } from '../data/catalog';
import { Scenario, type ScenarioParameters } from '../domain/scenario';
import { Highlight } from './highlight';
import { Observable } from './observable';

export interface Parameters extends ScenarioParameters {
  readonly testId: string;
}

export class ExplorerState {
  readonly parameters: Observable<Parameters>;
  readonly highlight = new Observable<Highlight>(Highlight.none);
  readonly guess = new Observable<number | null>(null);

  constructor(
    readonly catalog: Catalog,
    initialTest: TestProfile,
  ) {
    this.parameters = new Observable(ExplorerState.parametersOf(initialTest));
  }

  scenario(): Scenario {
    return new Scenario(this.parameters.get());
  }

  test(): TestProfile {
    return this.catalog.test(this.parameters.get().testId);
  }

  isCustomised(): boolean {
    const current = this.parameters.get();
    const reference = this.test();
    return current.sensitivity !== reference.sensitivity.value || current.specificity !== reference.specificity.value;
  }

  selectTest(test: TestProfile): void {
    this.parameters.set(ExplorerState.parametersOf(test));
  }

  change(changes: Partial<ScenarioParameters>): void {
    this.parameters.update((current) => ({ ...current, ...new Scenario({ ...current, ...changes }) }));
  }

  emphasise(highlight: Highlight): void {
    this.highlight.update((current) => (current.equals(highlight) ? current : highlight));
  }

  private static parametersOf(test: TestProfile): Parameters {
    return { testId: test.id, ...test.scenario() };
  }
}
