import { CrowdChart } from '../charts/crowdChart';
import { CROWD_SEED, CROWD_SIZE, HOVER_TRANSITION_MS } from '../config';
import { Crowd } from '../domain/crowd';
import { Outcome } from '../domain/outcome';
import { Random } from '../domain/random';
import type { ExplorerState } from '../state/explorerState';
import { required } from '../ui/dom';
import type { Motion } from '../ui/motion';
import { OutcomeStyle } from '../ui/theme';
import type { Tooltip } from '../ui/tooltip';
import { outcomeBinding } from './narrator';
import { ParameterControls } from './parameterControls';

export class CrowdSection {
  private readonly crowd = new Crowd(CROWD_SIZE, new Random(CROWD_SEED));
  private readonly chart: CrowdChart;

  constructor(root: HTMLElement, state: ExplorerState, tooltip: Tooltip, motion: Motion) {
    new ParameterControls(root, state);
    this.chart = new CrowdChart(
      required(root, '[data-chart="crowd"]'),
      `${CROWD_SIZE} людей: колір — результат тесту, заливка — хвороба. Стрілки переміщують курсор між людьми.`,
      motion,
      tooltip,
      (outcome) => state.inspect(outcome),
    );
    CrowdSection.buildLegend(required(root, '[data-legend="outcomes"]'), state);
    state.parameters.subscribe(() => this.render(state));
    state.highlight.subscribe(() => this.render(state, HOVER_TRANSITION_MS));
  }

  private render(state: ExplorerState, milliseconds?: number): void {
    const people = this.crowd.classify(state.scenario().countsAmong(CROWD_SIZE));
    this.chart.update({ people, highlight: state.highlight.get() }, milliseconds);
  }

  private static buildLegend(container: HTMLElement, state: ExplorerState): void {
    const items = Outcome.all.map((outcome) => CrowdSection.legendItem(outcome, state));
    container.replaceChildren(...items.map(({ item }) => item));
    state.pinned.subscribe((pinned) =>
      items.forEach(({ outcome, item }) => item.setAttribute('aria-pressed', String(outcome === pinned))),
    );
  }

  private static legendItem(outcome: Outcome, state: ExplorerState): { outcome: Outcome; item: HTMLButtonElement } {
    const item = document.createElement('button');
    item.type = 'button';
    item.className = 'legend-item';
    const label = document.createElement('span');
    label.textContent = `${outcome.label} (${outcome.nickname}): `;
    const value = document.createElement('strong');
    value.dataset['bind'] = outcomeBinding(outcome);
    item.append(OutcomeStyle.swatch(outcome), label, value);
    item.addEventListener('pointerenter', () => state.inspect(outcome));
    item.addEventListener('focus', () => state.inspect(outcome));
    item.addEventListener('pointerleave', () => state.inspect(document.activeElement === item ? outcome : null));
    item.addEventListener('blur', () => state.inspect(null));
    item.addEventListener('click', () => state.togglePin(outcome));
    return { outcome, item };
  }
}

