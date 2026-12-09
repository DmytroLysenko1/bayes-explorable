export class Motion {
  private readonly query = window.matchMedia('(prefers-reduced-motion: reduce)');

  get reduced(): boolean {
    return this.query.matches;
  }

  duration(milliseconds: number): number {
    return this.reduced ? 0 : milliseconds;
  }
}
