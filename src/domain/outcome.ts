export type OutcomeKind = 'truePositive' | 'falsePositive' | 'falseNegative' | 'trueNegative';

export class Outcome {
  static readonly truePositive = new Outcome('truePositive', 'Хворі, тест позитивний', 'влучання', true, true);
  static readonly falsePositive = new Outcome('falsePositive', 'Здорові, тест позитивний', 'хибна тривога', false, true);
  static readonly falseNegative = new Outcome('falseNegative', 'Хворі, тест негативний', 'пропуск', true, false);
  static readonly trueNegative = new Outcome('trueNegative', 'Здорові, тест негативний', 'правильне «ні»', false, false);

  static readonly all: readonly Outcome[] = [
    Outcome.truePositive,
    Outcome.falsePositive,
    Outcome.falseNegative,
    Outcome.trueNegative,
  ];

  private constructor(
    readonly kind: OutcomeKind,
    readonly label: string,
    readonly nickname: string,
    readonly sick: boolean,
    readonly testPositive: boolean,
  ) {}

  static classify(sick: boolean, testPositive: boolean): Outcome {
    const match = Outcome.all.find((outcome) => outcome.sick === sick && outcome.testPositive === testPositive);
    if (match === undefined) {
      throw new Error('unreachable outcome');
    }
    return match;
  }

  get correct(): boolean {
    return this.sick === this.testPositive;
  }

  get order(): number {
    return Outcome.all.indexOf(this);
  }
}
