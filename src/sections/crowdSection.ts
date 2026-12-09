import { CrowdChart } from '../charts/crowdChart';
import { CROWD_SEED, CROWD_SIZE, HOVER_TRANSITION_MS } from '../config';
import { Crowd } from '../domain/crowd';
import { Outcome } from '../domain/outcome';
import { Random } from '../domain/random';
import type { ExplorerState } from '../state/explorerState';
import { Highlight } from '../state/highlight';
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
      (outcome) => state.emphasise(outcome === null ? Highlight.none : Highlight.of(outcome)),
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
    container.replaceChildren(
      ...Outcome.all.map((outcome) => {
        const item = document.createElement('button');
        item.type = 'button';
        item.className = 'legend-item';
        const label = document.createElement('span');
        label.textContent = `${outcome.label} (${outcome.nickname}): `;
        const value = document.createElement('strong');
        value.dataset['bind'] = outcomeBinding(outcome);
        item.append(OutcomeStyle.swatch(outcome), label, value);
        const focus = () => state.emphasise(Highlight.of(outcome));
        const blur = () => state.emphasise(Highlight.none);
        item.addEventListener('pointerenter', focus);
        item.addEventListener('focus', focus);
        item.addEventListener('pointerleave', blur);
        item.addEventListener('blur', blur);
        return item;
      }),
    );
  }
}

