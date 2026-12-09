import type { Observable } from '../state/observable';

const SLIDER_STEPS = 1000;

export interface SliderScale {
  readonly steps: number;
  toValue(position: number): number;
  toPosition(value: number): number;
}

export class LinearScale implements SliderScale {
  constructor(
    private readonly min: number,
    private readonly max: number,
    readonly steps = SLIDER_STEPS,
  ) {}

  toValue(position: number): number {
    return this.min + (position / this.steps) * (this.max - this.min);
  }

  toPosition(value: number): number {
    return Math.round(((value - this.min) / (this.max - this.min)) * this.steps);
  }
}

export class LogScale implements SliderScale {
  private readonly linear: LinearScale;
  readonly steps = SLIDER_STEPS;

  constructor(min: number, max: number) {
    this.linear = new LinearScale(Math.log10(min), Math.log10(max));
  }

  toValue(position: number): number {
    return 10 ** this.linear.toValue(position);
  }

  toPosition(value: number): number {
    return this.linear.toPosition(Math.log10(value));
  }
}

export interface Lens<T> {
  read(state: T): number;
  write(value: number): void;
}

export class BoundSlider<T> {
  constructor(
    private readonly input: HTMLInputElement,
    private readonly output: HTMLOutputElement | null,
    private readonly scale: SliderScale,
    private readonly format: (value: number) => string,
    source: Observable<T>,
    private readonly lens: Lens<T>,
  ) {
    input.min = '0';
    input.max = String(scale.steps);
    input.step = '1';
    input.addEventListener('input', () => this.lens.write(this.scale.toValue(Number(this.input.value))));
    source.subscribe((state) => this.show(this.lens.read(state)));
  }

  private show(value: number): void {
    const text = this.format(value);
    const position = this.scale.toPosition(value);
    if (Number(this.input.value) !== position) {
      this.input.value = String(position);
    }
    this.input.setAttribute('aria-valuetext', text);
    if (this.output !== null) {
      this.output.textContent = text;
    }
  }
}
