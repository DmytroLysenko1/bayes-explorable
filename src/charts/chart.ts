import { select, type Selection } from 'd3';
import 'd3-transition';
import type { Motion } from '../ui/motion';

export const TRANSITION_MS = 600;

export interface Margin {
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
  readonly left: number;
}

export class Frame {
  constructor(
    readonly width: number,
    readonly height: number,
    readonly margin: Margin,
  ) {}

  get innerWidth(): number {
    return Math.max(0, this.width - this.margin.left - this.margin.right);
  }

  get innerHeight(): number {
    return Math.max(0, this.height - this.margin.top - this.margin.bottom);
  }
}

export type SvgSelection = Selection<SVGSVGElement, unknown, null, undefined>;
export type GroupSelection = Selection<SVGGElement, unknown, null, undefined>;

export abstract class Chart<Model> {
  protected readonly svg: SvgSelection;
  protected readonly plot: GroupSelection;
  private model: Model | null = null;
  private lastWidth = 0;

  constructor(
    protected readonly host: HTMLElement,
    description: string,
    protected readonly motion: Motion,
  ) {
    this.svg = select(host).append('svg').attr('role', this.role()).attr('aria-label', description);
    this.plot = this.svg.append('g').attr('class', 'plot');
    new ResizeObserver(() => this.onResize()).observe(host);
  }

  update(model: Model, milliseconds = TRANSITION_MS): void {
    this.model = model;
    this.redraw(this.motion.duration(milliseconds));
  }

  protected current(): Model | null {
    return this.model;
  }

  protected role(): string {
    return 'img';
  }

  protected abstract margin(width: number): Margin;

  protected abstract heightFor(width: number): number;

  protected abstract draw(model: Model, frame: Frame, duration: number): void;

  private onResize(): void {
    const width = this.host.clientWidth;
    if (width !== this.lastWidth) {
      this.redraw(0);
    }
  }

  private redraw(duration: number): void {
    const width = this.host.clientWidth;
    if (this.model === null || width === 0) {
      return;
    }
    this.lastWidth = width;
    const frame = new Frame(width, this.heightFor(width), this.margin(width));
    this.svg.attr('width', frame.width).attr('height', frame.height).attr('viewBox', `0 0 ${frame.width} ${frame.height}`);
    this.plot.attr('transform', `translate(${frame.margin.left},${frame.margin.top})`);
    this.draw(this.model, frame, duration);
  }
}
