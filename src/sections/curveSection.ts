import { MaternalAgeAxis, PrevalenceAxis, type CurveAxis } from '../charts/curveAxis';
import { PpvCurveChart, type CurveSeries } from '../charts/ppvCurveChart';
import type { AgeCurve, TestProfile } from '../data/catalog';
import type { ExplorerState } from '../state/explorerState';
import { Observable } from '../state/observable';
import { required } from '../ui/dom';
import type { Motion } from '../ui/motion';
import type { Tooltip } from '../ui/tooltip';

interface CurveMode {
  readonly axis: CurveAxis;
  includes(test: TestProfile): boolean;
  position(): number;
  move(position: number): void;
  activate(): void;
}

class PrevalenceMode implements CurveMode {
  readonly axis = new PrevalenceAxis();

  constructor(private readonly state: ExplorerState) {}

  includes(): boolean {
    return true;
  }

  position(): number {
    return this.state.parameters.get().prevalence;
  }

  move(position: number): void {
    this.state.change({ prevalence: position });
  }

  activate(): void {
    this.state.change({ prevalence: this.state.test().prevalence });
  }
}

const DEFAULT_MATERNAL_AGE = 30;

class MaternalAgeMode implements CurveMode {
  readonly axis: MaternalAgeAxis;
  private readonly age = new Observable(DEFAULT_MATERNAL_AGE);

  constructor(
    private readonly state: ExplorerState,
    private readonly curve: AgeCurve,
  ) {
    this.axis = new MaternalAgeAxis(curve);
  }

  includes(test: TestProfile): boolean {
    return test.id === this.curve.testId;
  }

  position(): number {
    return this.age.get();
  }

  move(position: number): void {
    this.age.set(position);
    this.state.change({ prevalence: this.curve.prevalenceAt(position) });
  }

  activate(): void {
    if (this.state.parameters.get().testId !== this.curve.testId) {
      this.state.selectTest(this.state.catalog.test(this.curve.testId));
    }
    this.move(this.age.get());
  }
}

export class CurveSection {
  private readonly modes: Readonly<Record<string, CurveMode>>;
  private readonly mode: Observable<CurveMode>;
  private readonly chart: PpvCurveChart;

  constructor(
    root: HTMLElement,
    private readonly state: ExplorerState,
    tooltip: Tooltip,
    motion: Motion,
  ) {
    const prevalence = new PrevalenceMode(state);
    this.modes = { prevalence, age: new MaternalAgeMode(state, state.catalog.ageCurve) };
    this.mode = new Observable<CurveMode>(prevalence);
    this.chart = new PpvCurveChart(
      required(root, '[data-chart="curve"]'),
      'Криві: як імовірність хвороби при позитивному тесті залежить від поширеності хвороби для кожного тесту',
      motion,
      tooltip,
      {
        move: (position) => this.mode.get().move(position),
        select: (id) => state.selectTest(state.catalog.test(id)),
      },
    );
    this.bindModeSwitch(root);
    state.parameters.subscribe(() => this.render());
    state.guess.subscribe(() => this.render());
    this.mode.subscribe(() => this.render());
  }

  private bindModeSwitch(root: HTMLElement): void {
    root.querySelectorAll<HTMLInputElement>('input[name="curve-axis"]').forEach((input) => {
      input.addEventListener('change', () => {
        const mode = this.modes[input.value];
        if (input.checked && mode !== undefined) {
          this.mode.set(mode);
          mode.activate();
        }
      });
    });
  }

  private render(): void {
    const mode = this.mode.get();
    this.chart.update({
      axis: mode.axis,
      series: this.series(mode),
      position: mode.position(),
      guess: this.state.guess.get(),
    });
  }

  private series(mode: CurveMode): CurveSeries[] {
    const parameters = this.state.parameters.get();
    return this.state.catalog.tests
      .filter((test) => mode.includes(test))
      .map((test) => {
        const selected = test.id === parameters.testId;
        return {
          id: test.id,
          label: test.shortName,
          sensitivity: selected ? parameters.sensitivity : test.sensitivity.value,
          specificity: selected ? parameters.specificity : test.specificity.value,
          emphasised: selected,
        };
      });
  }
}
