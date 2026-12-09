import { GuessChart } from '../charts/guessChart';
import { HYPOTHETICAL_TEST } from '../data/catalog';
import type { ExplorerState } from '../state/explorerState';
import { Observable } from '../state/observable';
import { required, TextBinder } from '../ui/dom';
import { oneIn, percent, percentagePoints } from '../ui/format';
import type { Motion } from '../ui/motion';
import { BoundSlider, LinearScale } from '../ui/slider';

const DEFAULT_GUESS = 0.5;
const GUESS_STEPS = 200;

export class HookSection {
  private readonly revealed = new Observable(false);
  private readonly answer = HYPOTHETICAL_TEST.scenario().positivePredictiveValue();
  private readonly chart: GuessChart;
  private readonly binder: TextBinder;
  private readonly revealedParts: readonly HTMLElement[];

  constructor(
    root: HTMLElement,
    private readonly state: ExplorerState,
    motion: Motion,
  ) {
    this.binder = new TextBinder(root);
    this.revealedParts = [...root.querySelectorAll<HTMLElement>('[data-reveal]')];
    this.bindPuzzle();
    this.chart = new GuessChart(
      required(root, '[data-chart="guess"]'),
      'Шкала від 0 до 100%: ваша відповідь і правильна відповідь',
      motion,
    );
    new BoundSlider<number | null>(
      required<HTMLInputElement>(root, 'input[data-control="guess"]'),
      required<HTMLOutputElement>(root, 'output[data-control="guess"]'),
      new LinearScale(0, 1, GUESS_STEPS),
      percent,
      state.guess,
      { read: (guess) => guess ?? DEFAULT_GUESS, write: (value) => state.guess.set(value) },
    );
    required<HTMLButtonElement>(root, 'button[data-control="reveal"]').addEventListener('click', () => this.reveal());
    state.guess.subscribe(() => this.render());
    this.revealed.subscribe(() => this.render());
  }

  private bindPuzzle(): void {
    this.binder.bindAll({
      'hook-prevalence': oneIn(HYPOTHETICAL_TEST.prevalence),
      'hook-sensitivity': percent(HYPOTHETICAL_TEST.sensitivity.value),
      'hook-specificity': percent(HYPOTHETICAL_TEST.specificity.value),
      answer: percent(this.answer),
    });
  }

  private reveal(): void {
    if (this.state.guess.get() === null) {
      this.state.guess.set(DEFAULT_GUESS);
    }
    this.revealed.set(true);
  }

  private render(): void {
    const guess = this.state.guess.get();
    const revealed = this.revealed.get();
    this.chart.update({ guess, answer: revealed ? this.answer : null });
    this.revealedParts.forEach((part) => {
      part.hidden = !revealed;
    });
    this.binder.bind('verdict', revealed && guess !== null ? HookSection.verdict(guess, this.answer) : '');
  }

  private static verdict(guess: number, answer: number): string {
    return `Ви відповіли ${percent(guess)} — це на ${percentagePoints(guess - answer)} ${guess > answer ? 'більше' : 'менше'}, ніж насправді.`;
  }
}
