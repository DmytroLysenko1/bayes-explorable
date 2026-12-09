import { OutcomeBars } from '../charts/outcomeBars';
import { CROWD_SIZE, HOVER_TRANSITION_MS } from '../config';
import { Outcome } from '../domain/outcome';
import type { ExplorerState } from '../state/explorerState';
import { Highlight } from '../state/highlight';
import { Observable } from '../state/observable';
import { required } from '../ui/dom';
import type { Motion } from '../ui/motion';

const POSITIVES = Outcome.all.filter((outcome) => outcome.testPositive);

export class FrequencySection {
  private readonly showAll = new Observable(false);
  private readonly chart: OutcomeBars;

  constructor(
    root: HTMLElement,
    private readonly state: ExplorerState,
    motion: Motion,
  ) {
    this.chart = new OutcomeBars(
      required(root, '[data-chart="frequencies"]'),
      `Скільки з ${CROWD_SIZE} людей потрапляє в кожну групу результатів`,
      motion,
      (outcome) => state.emphasise(outcome === null ? Highlight.none : Highlight.of(outcome)),
    );
    const toggle = required<HTMLButtonElement>(root, 'button[data-control="show-all"]');
    toggle.addEventListener('click', () => this.showAll.update((current) => !current));
    this.showAll.subscribe((all) => {
      toggle.setAttribute('aria-pressed', String(all));
      toggle.textContent = all ? 'Показати лише позитивні тести' : 'Показати всі чотири групи';
      this.render();
    });
    state.parameters.subscribe(() => this.render());
    state.highlight.subscribe(() => this.render(HOVER_TRANSITION_MS));
  }

  private render(milliseconds?: number): void {
    this.chart.update(
      {
        counts: this.state.scenario().countsAmong(CROWD_SIZE),
        shown: this.showAll.get() ? Outcome.all : POSITIVES,
        highlight: this.state.highlight.get(),
      },
      milliseconds,
    );
  }
}
