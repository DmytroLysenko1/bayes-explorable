import type { Catalog, TestProfile } from '../data/catalog';
import type { Outcome } from '../domain/outcome';
import { Scenario, type ScenarioParameters } from '../domain/scenario';
import { Highlight } from './highlight';
import { Observable } from './observable';

export interface Parameters extends ScenarioParameters {
  readonly testId: string;
}

export class ExplorerState {
  readonly parameters: Observable<Parameters>;
  readonly highlight = new Observable<Highlight>(Highlight.none);
  readonly pinned = new Observable<Outcome | null>(null);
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

  hasOwnAccuracy(): boolean {
    const current = this.parameters.get();
    const reference = this.test();
    return current.sensitivity !== reference.sensitivity.value || current.specificity !== reference.specificity.value;
  }

  hasOwnPrevalence(): boolean {
    return this.parameters.get().prevalence !== this.test().prevalence;
  }

  selectTest(test: TestProfile): void {
    this.parameters.set(ExplorerState.parametersOf(test));
  }

  restore(parameters: Parameters): void {
    this.parameters.set(parameters);
  }

  change(changes: Partial<ScenarioParameters>): void {
    this.parameters.update((current) => ({ ...current, ...new Scenario({ ...current, ...changes }) }));
  }

  inspect(outcome: Outcome | null): void {
    const focused = outcome ?? this.pinned.get();
    this.emphasise(focused === null ? Highlight.none : Highlight.of(focused));
  }

  togglePin(outcome: Outcome): void {
    this.pinned.update((current) => (current === outcome ? null : outcome));
    this.inspect(null);
  }

  private emphasise(highlight: Highlight): void {
    this.highlight.update((current) => (current.equals(highlight) ? current : highlight));
  }

  private static parametersOf(test: TestProfile): Parameters {
    return { testId: test.id, ...test.scenario() };
  }
}
