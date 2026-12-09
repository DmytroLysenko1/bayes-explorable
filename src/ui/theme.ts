import type { Outcome } from '../domain/outcome';

export const palette = {
  positive: '#D55E00',
  negative: '#0072B2',
  ink: '#1c1c22',
  muted: '#575763',
  faint: '#a4a4b0',
  grid: '#e4e4ea',
  surface: '#ffffff',
  paper: '#fbfaf7',
} as const;

export const DIMMED_OPACITY = 0.14;

export class OutcomeStyle {
  static stroke(outcome: Outcome): string {
    return outcome.testPositive ? palette.positive : palette.negative;
  }

  static fill(outcome: Outcome): string {
    return outcome.sick ? OutcomeStyle.stroke(outcome) : palette.surface;
  }

  static swatch(outcome: Outcome, size = 14): SVGSVGElement {
    const namespace = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(namespace, 'svg');
    svg.setAttribute('width', String(size));
    svg.setAttribute('height', String(size));
    svg.setAttribute('aria-hidden', 'true');
    const circle = document.createElementNS(namespace, 'circle');
    circle.setAttribute('cx', String(size / 2));
    circle.setAttribute('cy', String(size / 2));
    circle.setAttribute('r', String(size / 2 - 1.5));
    circle.setAttribute('fill', OutcomeStyle.fill(outcome));
    circle.setAttribute('stroke', OutcomeStyle.stroke(outcome));
    circle.setAttribute('stroke-width', '2');
    svg.append(circle);
    return svg;
  }
}

export function applyTheme(root: HTMLElement): void {
  Object.entries(palette).forEach(([name, color]) => root.style.setProperty(`--${name}`, color));
}
