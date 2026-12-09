import { drag, line, pointer, scaleLinear, type ScaleContinuousNumeric } from 'd3';
import { Scenario } from '../domain/scenario';
import { percent } from '../ui/format';
import type { Motion } from '../ui/motion';
import { palette } from '../ui/theme';
import type { Tooltip } from '../ui/tooltip';
import { drawBottomAxis, drawLeftAxis, layer } from './axes';
import { Chart, type Frame, type Margin } from './chart';
import type { CurveAxis } from './curveAxis';

export interface CurveSeries {
  readonly id: string;
  readonly label: string;
  readonly sensitivity: number;
  readonly specificity: number;
  readonly emphasised: boolean;
}

export interface PpvCurveModel {
  readonly axis: CurveAxis;
  readonly series: readonly CurveSeries[];
  readonly position: number;
  readonly guess: number | null;
}

export interface PpvCurveListener {
  move(position: number): void;
  select(seriesId: string): void;
}

interface Point {
  readonly x: number;
  readonly y: number;
}

const SAMPLES = 160;
const LABEL_GAP = 16;
const KEYBOARD_STEP_SHARE = 0.02;
const NARROW_WIDTH = 560;
const Y_TICKS = [0, 0.25, 0.5, 0.75, 1];
const KEY_DIRECTIONS: Readonly<Record<string, number>> = {
  ArrowRight: 1,
  ArrowUp: 1,
  ArrowLeft: -1,
  ArrowDown: -1,
};

export class PpvCurveChart extends Chart<PpvCurveModel> {
  private x: ScaleContinuousNumeric<number, number> = scaleLinear();

  constructor(
    host: HTMLElement,
    description: string,
    motion: Motion,
    private readonly tooltip: Tooltip,
    private readonly listener: PpvCurveListener,
  ) {
    super(host, description, motion);
  }

  protected margin(width: number): Margin {
    return { top: 16, right: width < NARROW_WIDTH ? 104 : 130, bottom: 52, left: 48 };
  }

  protected heightFor(width: number): number {
    return Math.round(Math.min(440, Math.max(300, width * 0.55)));
  }

  protected draw(model: PpvCurveModel, frame: Frame, duration: number): void {
    this.x = model.axis.scale(frame.innerWidth);
    const y = scaleLinear().domain([0, 1]).range([frame.innerHeight, 0]);
    const ppvAt = (series: CurveSeries, position: number) =>
      new Scenario({ ...series, prevalence: model.axis.prevalenceAt(position) }).positivePredictiveValue();

    drawLeftAxis(this.plot, y, { ticks: Y_TICKS, format: percent, gridLength: frame.innerWidth });
    drawBottomAxis(this.plot, this.x, frame.innerHeight, { ticks: model.axis.ticks, format: (v) => model.axis.formatTick(v) });
    this.drawTitles(model, frame);
    this.drawGuess(model, frame, y);

    const ordered = [...model.series].sort((a, b) => Number(a.emphasised) - Number(b.emphasised));
    const pathOf = line<Point>()
      .x((point) => point.x)
      .y((point) => point.y);
    const samples = Array.from({ length: SAMPLES + 1 }, (_, index) => this.x.invert((index / SAMPLES) * frame.innerWidth));

    layer(this.plot, 'curves')
      .selectAll<SVGPathElement, CurveSeries>('path')
      .data(ordered, (series) => series.id)
      .join('path')
      .attr('fill', 'none')
      .attr('stroke-linejoin', 'round')
      .attr('class', 'curve')
      .on('click', (_, series) => this.listener.select(series.id))
      .raise()
      .transition()
      .duration(duration)
      .attr('stroke', (series) => (series.emphasised ? palette.ink : palette.faint))
      .attr('stroke-width', (series) => (series.emphasised ? 3 : 1.5))
      .attr('d', (series) => pathOf(samples.map((position) => ({ x: this.x(position), y: y(ppvAt(series, position)) }))));

    this.drawLabels(model, frame, y, ppvAt);
    this.drawOverlay(model, frame, ppvAt);
    this.drawMarker(model, y, ppvAt, duration);
  }

  private drawTitles(model: PpvCurveModel, frame: Frame): void {
    layer(this.plot, 'titles')
      .selectAll('text')
      .data([
        { text: model.axis.title, x: frame.innerWidth / 2, y: frame.innerHeight + 44, anchor: 'middle' },
        { text: 'Шанс хвороби при позитивному тесті', x: 0, y: -4, anchor: 'start' },
      ])
      .join('text')
      .attr('class', 'axis-title')
      .attr('x', (title) => title.x)
      .attr('y', (title) => title.y)
      .attr('text-anchor', (title) => title.anchor)
      .text((title) => title.text);
  }

  private drawGuess(model: PpvCurveModel, frame: Frame, y: (value: number) => number): void {
    const guesses = model.guess === null ? [] : [model.guess];
    const group = layer(this.plot, 'guess');
    group
      .selectAll('line')
      .data(guesses)
      .join('line')
      .attr('x1', 0)
      .attr('x2', frame.innerWidth)
      .attr('y1', (guess) => y(guess))
      .attr('y2', (guess) => y(guess))
      .attr('stroke', palette.muted)
      .attr('stroke-dasharray', '5 5');
    group
      .selectAll('text')
      .data(guesses)
      .join('text')
      .attr('class', 'annotation')
      .attr('x', 4)
      .attr('y', (guess) => y(guess) - 6)
      .text((guess) => `ваша здогадка з початку: ${percent(guess)}`);
  }

  private drawLabels(
    model: PpvCurveModel,
    frame: Frame,
    y: (value: number) => number,
    ppvAt: (series: CurveSeries, position: number) => number,
  ): void {
    const end = model.axis.domain()[1];
    const placed = model.series
      .map((series) => ({ series, y: y(ppvAt(series, end)) }))
      .sort((a, b) => a.y - b.y)
      .reduce<{ series: CurveSeries; y: number }[]>((labels, label) => {
        const previous = labels[labels.length - 1];
        const minimum = previous === undefined ? label.y : Math.max(label.y, previous.y + LABEL_GAP);
        return [...labels, { series: label.series, y: minimum }];
      }, []);

    layer(this.plot, 'labels')
      .selectAll<SVGTextElement, { series: CurveSeries; y: number }>('text')
      .data(placed, (label) => label.series.id)
      .join('text')
      .attr('class', (label) => (label.series.emphasised ? 'series-label emphasised' : 'series-label'))
      .attr('x', frame.innerWidth + 8)
      .attr('y', (label) => label.y)
      .attr('dy', '0.35em')
      .text((label) => label.series.label)
      .on('click', (_, label) => this.listener.select(label.series.id));
  }

  private drawOverlay(model: PpvCurveModel, frame: Frame, ppvAt: (series: CurveSeries, position: number) => number): void {
    const rule = layer(this.plot, 'rule')
      .selectAll('line')
      .data([null])
      .join('line')
      .attr('y1', 0)
      .attr('y2', frame.innerHeight)
      .attr('stroke', palette.muted)
      .attr('opacity', 0)
      .attr('pointer-events', 'none');

    layer(this.plot, 'overlay')
      .selectAll('rect')
      .data([null])
      .join('rect')
      .attr('width', frame.innerWidth)
      .attr('height', frame.innerHeight)
      .attr('fill', 'transparent')
      .on('pointermove', (event: PointerEvent) => {
        const [px] = pointer(event, this.plot.node());
        const position = this.x.invert(px);
        rule.attr('x1', px).attr('x2', px).attr('opacity', 0.6);
        this.tooltip.show(
          [model.axis.describe(position), ...model.series.map((series) => `${series.label}: ${percent(ppvAt(series, position))}`)],
          event.clientX,
          event.clientY,
        );
      })
      .on('pointerleave', () => {
        rule.attr('opacity', 0);
        this.tooltip.hide();
      })
      .on('click', (event: PointerEvent) => this.listener.move(this.x.invert(pointer(event, this.plot.node())[0])));
    layer(this.plot, 'overlay').lower();
  }

  private drawMarker(
    model: PpvCurveModel,
    y: (value: number) => number,
    ppvAt: (series: CurveSeries, position: number) => number,
    duration: number,
  ): void {
    const emphasised = model.series.filter((series) => series.emphasised);
    const marker = layer(this.plot, 'marker')
      .selectAll<SVGGElement, CurveSeries>('g.handle')
      .data(emphasised, (series) => series.id)
      .join((enter) => {
        const handle = enter.append('g').attr('class', 'handle').attr('tabindex', 0).attr('role', 'slider');
        handle.append('circle').attr('class', 'hit').attr('r', 18).attr('fill', 'transparent');
        handle.append('circle').attr('class', 'dot').attr('r', 8).attr('stroke-width', 3);
        handle.append('text').attr('class', 'marker-label').attr('text-anchor', 'middle').attr('y', -16);
        return handle;
      })
      .attr('aria-label', 'Положення на кривій: стрілки вліво і вправо змінюють поширеність')
      .attr('aria-valuemin', model.axis.domain()[0])
      .attr('aria-valuemax', model.axis.domain()[1])
      .attr('aria-valuenow', model.position)
      .attr('aria-valuetext', (series) => `${model.axis.describe(model.position)}; позитивний тест означає хворобу в ${percent(ppvAt(series, model.position))} випадків`)
      .on('keydown', (event: KeyboardEvent) => this.onKey(event, model));

    marker.select('circle.dot').attr('fill', palette.positive).attr('stroke', palette.surface);
    marker.select('text.marker-label').text((series) => percent(ppvAt(series, model.position)));
    marker
      .transition()
      .duration(duration)
      .attr('transform', (series) => `translate(${this.x(model.position)},${y(ppvAt(series, model.position))})`);

    marker.call(
      drag<SVGGElement, CurveSeries>().on('drag', (event: { x: number }) => {
        this.listener.move(this.x.invert(event.x));
      }),
    );
  }

  private onKey(event: KeyboardEvent, model: PpvCurveModel): void {
    const direction = KEY_DIRECTIONS[event.key];
    if (direction === undefined) {
      return;
    }
    event.preventDefault();
    const [, width] = this.x.range() as [number, number];
    this.listener.move(this.x.invert(this.x(model.position) + direction * width * KEYBOARD_STEP_SHARE));
  }
}
