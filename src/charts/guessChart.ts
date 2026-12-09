import { scaleLinear } from 'd3';
import { percent } from '../ui/format';
import { palette } from '../ui/theme';
import { drawBottomAxis, layer } from './axes';
import { Chart, type Frame, type Margin } from './chart';

export interface GuessModel {
  readonly guess: number | null;
  readonly answer: number | null;
}

interface Marker {
  readonly id: 'guess' | 'answer';
  readonly value: number;
  readonly label: string;
  readonly color: string;
  readonly filled: boolean;
}

const PERCENT_TICKS = [0, 0.25, 0.5, 0.75, 1];
const EDGE_SHARE = 0.2;

export class GuessChart extends Chart<GuessModel> {
  protected margin(): Margin {
    return { top: 34, right: 24, bottom: 34, left: 24 };
  }

  protected heightFor(): number {
    return 110;
  }

  protected draw(model: GuessModel, frame: Frame, duration: number): void {
    const x = scaleLinear().domain([0, 1]).range([0, frame.innerWidth]);
    const baseline = frame.innerHeight / 2;
    drawBottomAxis(this.plot, x, frame.innerHeight, { ticks: PERCENT_TICKS, format: percent });

    layer(this.plot, 'track')
      .selectAll('line')
      .data([null])
      .join('line')
      .attr('x1', 0)
      .attr('x2', frame.innerWidth)
      .attr('y1', baseline)
      .attr('y2', baseline)
      .attr('stroke', palette.grid)
      .attr('stroke-width', 6)
      .attr('stroke-linecap', 'round');

    const markers = GuessChart.markers(model);
    this.drawGap(model, x, baseline, duration);

    layer(this.plot, 'markers')
      .selectAll<SVGGElement, Marker>('g.marker')
      .data(markers, (marker) => marker.id)
      .join(
        (enter) => {
          const group = enter.append('g').attr('class', 'marker').attr('opacity', 0);
          group.append('circle').attr('r', 9).attr('stroke-width', 3);
          group.append('text');
          return group.attr('transform', (marker) => `translate(${x(marker.value)},${baseline})`);
        },
        (update) => update,
        (exit) => exit.transition().duration(duration).attr('opacity', 0).remove(),
      )
      .call((group) =>
        group
          .select('circle')
          .attr('fill', (marker) => (marker.filled ? marker.color : palette.surface))
          .attr('stroke', (marker) => marker.color),
      )
      .call((group) =>
        group
          .select('text')
          .attr('y', (marker) => (marker.id === 'guess' ? -16 : 28))
          .attr('text-anchor', (marker) => GuessChart.anchor(marker.value))
          .text((marker) => `${marker.label}: ${percent(marker.value)}`),
      )
      .transition()
      .duration(duration)
      .attr('opacity', 1)
      .attr('transform', (marker) => `translate(${x(marker.value)},${baseline})`);
  }

  private drawGap(model: GuessModel, x: (value: number) => number, baseline: number, duration: number): void {
    const gap = model.guess !== null && model.answer !== null ? [{ from: model.guess, to: model.answer }] : [];
    layer(this.plot, 'gap')
      .selectAll('line')
      .data(gap)
      .join(
        (enter) =>
          enter
            .append('line')
            .attr('x1', (d) => x(d.from))
            .attr('x2', (d) => x(d.from))
            .attr('y1', baseline)
            .attr('y2', baseline),
        (update) => update,
        (exit) => exit.remove(),
      )
      .attr('stroke', palette.positive)
      .attr('stroke-width', 3)
      .attr('stroke-dasharray', '4 4')
      .transition()
      .duration(duration)
      .attr('x1', (d) => x(d.from))
      .attr('x2', (d) => x(d.to));
  }

  private static anchor(value: number): string {
    if (value < EDGE_SHARE) {
      return 'start';
    }
    if (value > 1 - EDGE_SHARE) {
      return 'end';
    }
    return 'middle';
  }

  private static markers(model: GuessModel): Marker[] {
    const markers: Marker[] = [];
    if (model.guess !== null) {
      markers.push({ id: 'guess', value: model.guess, label: 'Ваша відповідь', color: palette.ink, filled: false });
    }
    if (model.answer !== null) {
      markers.push({ id: 'answer', value: model.answer, label: 'Насправді', color: palette.positive, filled: true });
    }
    return markers;
  }
}
