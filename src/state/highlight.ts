import type { Outcome, OutcomeKind } from '../domain/outcome';

export class Highlight {
  static readonly none = new Highlight(new Set());

  private constructor(private readonly kinds: ReadonlySet<OutcomeKind>) {}

  static of(...outcomes: readonly Outcome[]): Highlight {
    return new Highlight(new Set(outcomes.map((outcome) => outcome.kind)));
  }

  get active(): boolean {
    return this.kinds.size > 0;
  }

  dims(outcome: Outcome): boolean {
    return this.active && !this.kinds.has(outcome.kind);
  }

  equals(other: Highlight): boolean {
    return this.kinds.size === other.kinds.size && [...this.kinds].every((kind) => other.kinds.has(kind));
  }
}
