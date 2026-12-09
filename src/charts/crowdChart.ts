import { pointer } from 'd3';
import type { Person } from '../domain/crowd';
import type { Outcome } from '../domain/outcome';
import type { Highlight } from '../state/highlight';
import type { Motion } from '../ui/motion';
import { DIMMED_OPACITY, OutcomeStyle, palette } from '../ui/theme';
import type { Tooltip } from '../ui/tooltip';
import { layer } from './axes';
import { Chart, type Frame, type Margin } from './chart';

export interface CrowdModel {
  readonly people: readonly Person[];
  readonly highlight: Highlight;
}

interface Placed {
  readonly person: Person;
  readonly column: number;
  readonly row: number;
}

const NARROW_WIDTH = 520;
const NARROW_COLUMNS = 25;
const WIDE_COLUMNS = 40;
const RADIUS_SHARE = 0.36;
const STAGGER_MS = 300;

const KEY_STEPS: Readonly<Record<string, (columns: number) => number>> = {
  ArrowRight: () => 1,
  ArrowLeft: () => -1,
  ArrowDown: (columns) => columns,
  ArrowUp: (columns) => -columns,
};

export class CrowdChart extends Chart<CrowdModel> {
  private placed: readonly Placed[] = [];
  private cell = 0;
  private columns = WIDE_COLUMNS;
  private activeIndex: number | null = null;

  constructor(
    host: HTMLElement,
    description: string,
    motion: Motion,
    private readonly tooltip: Tooltip,
    private readonly onInspect: (outcome: Outcome | null) => void,
  ) {
    super(host, description, motion);
    this.svg.attr('tabindex', 0).attr('class', 'crowd');
    this.svg.on('pointermove', (event: PointerEvent) => this.inspectAt(event));
    this.svg.on('pointerleave blur', () => this.release());
    this.svg.on('keydown', (event: KeyboardEvent) => this.onKey(event));
    this.svg.on('focus', () => this.activate(this.activeIndex ?? 0));
  }

  protected override role(): string {
    return 'application';
  }

  protected margin(): Margin {
    return { top: 4, right: 4, bottom: 4, left: 4 };
  }

  protected heightFor(width: number): number {
    const columns = CrowdChart.columnsFor(width);
    const cell = (width - 8) / columns;
    const people = this.current()?.people.length ?? 0;
    return Math.ceil(people / columns) * cell + 8;
  }

  protected draw(model: CrowdModel, frame: Frame, duration: number): void {
    this.columns = CrowdChart.columnsFor(frame.width);
    this.cell = frame.innerWidth / this.columns;
    this.placed = this.place(model.people);
    const radius = Math.max(1.5, this.cell * RADIUS_SHARE);
    const centre = (index: number) => (index + 0.5) * this.cell;
    const total = Math.max(1, this.placed.length);

    layer(this.plot, 'people')
      .selectAll<SVGCircleElement, Placed>('circle')
      .data(this.placed, (placed) => placed.person.id)
      .join(
        (enter) =>
          enter
            .append('circle')
            .attr('cx', (placed) => centre(placed.column))
            .attr('cy', (placed) => centre(placed.row))
            .attr('r', 0),
        (update) => update,
        (exit) => exit.transition().duration(duration).attr('r', 0).remove(),
      )
      .attr('stroke-width', Math.max(1, radius * 0.4))
      .transition()
      .duration(duration)
      .delay((_, index) => (duration === 0 ? 0 : (index / total) * STAGGER_MS))
      .attr('cx', (placed) => centre(placed.column))
      .attr('cy', (placed) => centre(placed.row))
      .attr('r', radius)
      .attr('fill', (placed) => OutcomeStyle.fill(placed.person.outcome))
      .attr('stroke', (placed) => OutcomeStyle.stroke(placed.person.outcome))
      .attr('opacity', (placed) => (model.highlight.dims(placed.person.outcome) ? DIMMED_OPACITY : 1));

    this.drawCursor(radius);
  }

  private place(people: readonly Person[]): Placed[] {
    return [...people]
      .sort((a, b) => a.outcome.order - b.outcome.order || a.id - b.id)
      .map((person, index) => ({ person, column: index % this.columns, row: Math.floor(index / this.columns) }));
  }

  private drawCursor(radius: number): void {
    const active = this.activeIndex === null ? [] : this.placed.slice(this.activeIndex, this.activeIndex + 1);
    layer(this.plot, 'cursor')
      .selectAll('circle')
      .data(active)
      .join('circle')
      .attr('cx', (placed) => (placed.column + 0.5) * this.cell)
      .attr('cy', (placed) => (placed.row + 0.5) * this.cell)
      .attr('r', radius + 3)
      .attr('fill', 'none')
      .attr('stroke', palette.ink)
      .attr('stroke-width', 2)
      .attr('pointer-events', 'none');
  }

  private inspectAt(event: PointerEvent): void {
    const [x, y] = pointer(event, this.plot.node());
    const column = Math.floor(x / this.cell);
    const row = Math.floor(y / this.cell);
    const index = row * this.columns + column;
    if (column < 0 || column >= this.columns || index < 0 || index >= this.placed.length) {
      this.release();
      return;
    }
    this.activate(index);
  }

  private onKey(event: KeyboardEvent): void {
    if (event.key === 'Escape') {
      this.release();
      return;
    }
    const step = KEY_STEPS[event.key];
    if (step === undefined) {
      return;
    }
    event.preventDefault();
    const next = (this.activeIndex ?? 0) + step(this.columns);
    this.activate(Math.min(Math.max(next, 0), this.placed.length - 1));
  }

  private activate(index: number): void {
    const placed = this.placed[index];
    if (placed === undefined) {
      return;
    }
    this.activeIndex = index;
    this.drawCursor(Math.max(1.5, this.cell * RADIUS_SHARE));
    const bounds = this.host.getBoundingClientRect();
    const margin = this.margin();
    this.tooltip.show(
      CrowdChart.describe(placed.person),
      bounds.left + margin.left + (placed.column + 0.5) * this.cell,
      bounds.top + margin.top + (placed.row + 0.5) * this.cell,
    );
    this.onInspect(placed.person.outcome);
  }

  private release(): void {
    this.activeIndex = null;
    this.drawCursor(0);
    this.tooltip.hide();
    this.onInspect(null);
  }

  private static describe(person: Person): string[] {
    const { outcome } = person;
    return [
      `Людина №${person.id + 1}`,
      `${outcome.sick ? 'Хвора' : 'Здорова'}, тест ${outcome.testPositive ? 'позитивний' : 'негативний'}`,
      `Це ${outcome.nickname}`,
    ];
  }

  private static columnsFor(width: number): number {
    return width < NARROW_WIDTH ? NARROW_COLUMNS : WIDE_COLUMNS;
  }
}
