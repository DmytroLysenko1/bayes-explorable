import { scaleBand, scaleLinear } from 'd3';
import type { Outcome } from '../domain/outcome';
import type { OutcomeCounts } from '../domain/outcomeCounts';
import type { Highlight } from '../state/highlight';
import { count, counted, PERSONS_NOMINATIVE } from '../ui/format';
import type { Motion } from '../ui/motion';
import { DIMMED_OPACITY, OutcomeStyle } from '../ui/theme';
import { drawBottomAxis, layer } from './axes';
import { Chart, type Frame, type Margin } from './chart';

export interface OutcomeBarsModel {
  readonly counts: OutcomeCounts;
  readonly shown: readonly Outcome[];
  readonly highlight: Highlight;
}

const ROW_HEIGHT = 52;
const BAR_HEIGHT = 20;
const LABEL_GAP = 8;
const AXIS_TICKS = 4;

export class OutcomeBars extends Chart<OutcomeBarsModel> {
  constructor(
    host: HTMLElement,
    description: string,
    motion: Motion,
    private readonly onInspect: (outcome: Outcome | null) => void,
  ) {
    super(host, description, motion);
  }

  protected override role(): string {
    return 'list';
  }

  protected margin(): Margin {
    return { top: 8, right: 56, bottom: 30, left: 4 };
  }

  protected heightFor(): number {
    const rows = this.current()?.shown.length ?? 0;
    return rows * ROW_HEIGHT + 38;
  }

  protected draw(model: OutcomeBarsModel, frame: Frame, duration: number): void {
    const largest = Math.max(1, ...model.shown.map((outcome) => model.counts.of(outcome)));
    const x = scaleLinear().domain([0, largest]).nice(AXIS_TICKS).range([0, frame.innerWidth]);
    const y = scaleBand<string>()
      .domain(model.shown.map((outcome) => outcome.kind))
      .range([0, frame.innerHeight]);

    drawBottomAxis(this.plot, x, frame.innerHeight, {
      ticks: x.ticks(AXIS_TICKS),
      format: count,
      gridLength: frame.innerHeight,
    });

    layer(this.plot, 'rows')
      .selectAll<SVGGElement, Outcome>('g.row')
      .data(model.shown, (outcome) => outcome.kind)
      .join(
        (enter) => {
          const row = enter
            .append('g')
            .attr('class', 'row')
            .attr('role', 'listitem')
            .attr('tabindex', 0)
            .attr('opacity', 0)
            .attr('transform', (outcome) => `translate(0,${y(outcome.kind) ?? 0})`)
            .on('pointerenter focus', (_, outcome) => this.onInspect(outcome))
            .on('pointerleave blur', () => this.onInspect(null));
          row.append('rect').attr('class', 'hit').attr('fill', 'transparent');
          row.append('text').attr('class', 'row-label');
          row.append('rect').attr('class', 'bar').attr('rx', 3).attr('width', 0).attr('stroke-width', 2);
          row.append('text').attr('class', 'value');
          return row;
        },
        (update) => update,
        (exit) => exit.transition().duration(duration).attr('opacity', 0).remove(),
      )
      .attr('aria-label', (outcome) => `${outcome.label}: ${counted(model.counts.of(outcome), PERSONS_NOMINATIVE)}`)
      .call((row) =>
        row
          .select('rect.hit')
          .attr('width', frame.innerWidth + frame.margin.right)
          .attr('height', ROW_HEIGHT),
      )
      .call((row) =>
        row
          .select('text.row-label')
          .attr('y', LABEL_GAP + 8)
          .text((outcome) => `${outcome.label} — ${outcome.nickname}`),
      )
      .call((row) =>
        row
          .select('rect.bar')
          .attr('y', LABEL_GAP + 14)
          .attr('height', BAR_HEIGHT)
          .attr('fill', (outcome) => OutcomeStyle.fill(outcome))
          .attr('stroke', (outcome) => OutcomeStyle.stroke(outcome))
          .transition()
          .duration(duration)
          .attr('width', (outcome) => x(model.counts.of(outcome))),
      )
      .call((row) =>
        row
          .select('text.value')
          .attr('y', LABEL_GAP + 14 + BAR_HEIGHT / 2)
          .attr('dy', '0.35em')
          .text((outcome) => count(model.counts.of(outcome)))
          .transition()
          .duration(duration)
          .attr('x', (outcome) => x(model.counts.of(outcome)) + 6),
      )
      .transition()
      .duration(duration)
      .attr('opacity', (outcome) => (model.highlight.dims(outcome) ? DIMMED_OPACITY + 0.2 : 1))
      .attr('transform', (outcome) => `translate(0,${y(outcome.kind) ?? 0})`);
  }
}
