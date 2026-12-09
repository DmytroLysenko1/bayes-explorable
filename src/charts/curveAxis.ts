import { scaleLinear, scaleLog, type ScaleContinuousNumeric } from 'd3';
import type { AgeCurve } from '../data/catalog';
import { counted, oneIn, YEARS_GENITIVE } from '../ui/format';

export interface CurveAxis {
  readonly title: string;
  readonly ticks: readonly number[];
  domain(): readonly [number, number];
  scale(width: number): ScaleContinuousNumeric<number, number>;
  prevalenceAt(position: number): number;
  formatTick(position: number): string;
  describe(position: number): string;
}

export class PrevalenceAxis implements CurveAxis {
  readonly title = 'Поширеність хвороби (логарифмічна шкала)';
  readonly ticks = [0.0001, 0.001, 0.01, 0.1, 0.5];

  domain(): readonly [number, number] {
    return [0.0001, 0.5];
  }

  scale(width: number): ScaleContinuousNumeric<number, number> {
    return scaleLog().domain([...this.domain()]).range([0, width]).clamp(true);
  }

  prevalenceAt(position: number): number {
    return position;
  }

  formatTick(position: number): string {
    return oneIn(position);
  }

  describe(position: number): string {
    return `Хворіє ${oneIn(position)}`;
  }
}

export class MaternalAgeAxis implements CurveAxis {
  readonly title = 'Вік матері на момент пологів, років';
  readonly ticks: readonly number[];

  constructor(private readonly curve: AgeCurve) {
    const [first, last] = curve.ageRange;
    this.ticks = [20, 25, 30, 35, 40, 45].filter((age) => age >= first && age <= last);
  }

  domain(): readonly [number, number] {
    return this.curve.ageRange;
  }

  scale(width: number): ScaleContinuousNumeric<number, number> {
    return scaleLinear().domain([...this.domain()]).range([0, width]).clamp(true);
  }

  prevalenceAt(position: number): number {
    return this.curve.prevalenceAt(position);
  }

  formatTick(position: number): string {
    return String(position);
  }

  describe(position: number): string {
    return `Матері ${counted(Math.round(position), YEARS_GENITIVE)}: синдром Дауна в ${oneIn(this.prevalenceAt(position))} живонароджених`;
  }
}
