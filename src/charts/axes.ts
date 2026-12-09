import { axisBottom, axisLeft, type ScaleContinuousNumeric } from 'd3';
import type { GroupSelection } from './chart';

export interface AxisOptions {
  readonly ticks: readonly number[];
  readonly format: (value: number) => string;
  readonly gridLength?: number;
}

export function drawBottomAxis(
  parent: GroupSelection,
  scale: ScaleContinuousNumeric<number, number>,
  offsetY: number,
  options: AxisOptions,
): void {
  const group = layer(parent, 'axis axis-x').attr('transform', `translate(0,${offsetY})`);
  group.call(
    axisBottom(scale)
      .tickValues([...options.ticks])
      .tickFormat((value) => options.format(Number(value)))
      .tickSize(options.gridLength === undefined ? 6 : -options.gridLength)
      .tickPadding(8),
  );
  group.select('.domain').remove();
}

export function drawLeftAxis(
  parent: GroupSelection,
  scale: ScaleContinuousNumeric<number, number>,
  options: AxisOptions,
): void {
  const group = layer(parent, 'axis axis-y');
  group.call(
    axisLeft(scale)
      .tickValues([...options.ticks])
      .tickFormat((value) => options.format(Number(value)))
      .tickSize(options.gridLength === undefined ? 6 : -options.gridLength)
      .tickPadding(8),
  );
  group.select('.domain').remove();
}

export function layer(parent: GroupSelection, className: string): GroupSelection {
  const selector = `:scope > g.${className.split(' ').join('.')}`;
  const existing = parent.select<SVGGElement>(selector);
  return (existing.empty() ? parent.append('g').attr('class', className) : existing) as unknown as GroupSelection;
}
