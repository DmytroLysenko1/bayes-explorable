import { MaternalAgeAxis, PrevalenceAxis, type CurveAxis } from '../charts/curveAxis';
import { PpvCurveChart, type CurveSeries } from '../charts/ppvCurveChart';
import type { AgeCurve, TestProfile } from '../data/catalog';
import type { ExplorerState, Parameters } from '../state/explorerState';
import { Observable } from '../state/observable';
import { required, TextBinder } from '../ui/dom';
import { percent } from '../ui/format';
import type { Motion } from '../ui/motion';
import type { Tooltip } from '../ui/tooltip';

interface CurveMode {
  readonly axis: CurveAxis;
  includes(test: TestProfile): boolean;
  applies(parameters: Parameters): boolean;
  position(): number;
  move(position: number): void;
  enter(): void;
  leave(): void;
}

class PrevalenceMode implements CurveMode {
  readonly axis = new PrevalenceAxis();

  constructor(private readonly state: ExplorerState) {}

  includes(): boolean {
    return true;
  }

  applies(): boolean {
    return true;
  }

  position(): number {
    return this.state.parameters.get().prevalence;
  }

  move(position: number): void {
    this.state.change({ prevalence: position });
  }

  enter(): void {}

  leave(): void {}
}

class MaternalAgeMode implements CurveMode {
  readonly axis: MaternalAgeAxis;
  private before: Parameters | null = null;

  constructor(
    private readonly state: ExplorerState,
    private readonly curve: AgeCurve,
  ) {
    this.axis = new MaternalAgeAxis(curve);
  }

  includes(test: TestProfile): boolean {
    return test.id === this.curve.testId;
  }

  applies(parameters: Parameters): boolean {
    return parameters.testId === this.curve.testId && this.curve.covers(parameters.prevalence);
  }

  position(): number {
    return this.curve.ageAt(this.state.parameters.get().prevalence);
  }

  move(position: number): void {
    this.state.change({ prevalence: this.curve.prevalenceAt(position) });
  }

  enter(): void {
    const current = this.state.parameters.get();
    if (this.applies(current)) {
      return;
    }
    this.before = current;
    this.state.selectTest(this.state.catalog.test(this.curve.testId));
  }

  leave(): void {
    const before = this.before;
    this.before = null;
    if (before !== null && this.applies(this.state.parameters.get())) {
      this.state.restore(before);
    }
  }
}

export class CurveSection {
  private readonly modes: Readonly<Record<string, CurveMode>>;
  private readonly fallback: CurveMode;
  private readonly mode: Observable<CurveMode>;
  private readonly switches: readonly HTMLInputElement[];
  private readonly chart: PpvCurveChart;

  constructor(
    root: HTMLElement,
    private readonly state: ExplorerState,
    tooltip: Tooltip,
    motion: Motion,
  ) {
    this.fallback = new PrevalenceMode(state);
    this.modes = { prevalence: this.fallback, age: new MaternalAgeMode(state, state.catalog.ageCurve) };
    this.mode = new Observable<CurveMode>(this.fallback);
    this.switches = [...root.querySelectorAll<HTMLInputElement>('input[name="curve-axis"]')];
    new TextBinder(root).bind(
      'nipt-specificity',
      percent(state.catalog.test(state.catalog.ageCurve.testId).specificity.value),
    );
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
    this.bindModeSwitch();
    state.parameters.subscribe(() => this.keepModeApplicable());
    state.parameters.subscribe(() => this.render());
    state.guess.subscribe(() => this.render());
    this.mode.subscribe((mode) => this.reflectMode(mode));
  }

  private bindModeSwitch(): void {
    this.switches.forEach((input) => {
      input.addEventListener('change', () => {
        const mode = this.modes[input.value];
        if (input.checked && mode !== undefined) {
          this.switchTo(mode);
        }
      });
    });
  }

  private switchTo(next: CurveMode): void {
    const current = this.mode.get();
    if (current === next) {
      return;
    }
    this.mode.set(next);
    current.leave();
    next.enter();
  }

  private keepModeApplicable(): void {
    if (!this.mode.get().applies(this.state.parameters.get())) {
      this.switchTo(this.fallback);
    }
  }

  private reflectMode(mode: CurveMode): void {
    this.switches.forEach((input) => {
      input.checked = this.modes[input.value] === mode;
    });
    this.render();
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
