import { Evidence } from '../domain/evidence';
import { Scenario } from '../domain/scenario';
import { TestUncertainty } from '../domain/uncertainty';

interface MeasurementJson {
  readonly value: number;
  readonly ciLow: number | null;
  readonly ciHigh: number | null;
  readonly observedN: number;
  readonly effectiveN: number;
}

interface CitationJson {
  readonly citation: string;
  readonly url: string;
}

interface TestJson {
  readonly id: string;
  readonly name: string;
  readonly shortName: string;
  readonly condition: string;
  readonly sensitivity: MeasurementJson;
  readonly specificity: MeasurementJson;
  readonly prevalence: number;
  readonly prevalenceNote: string;
  readonly source: CitationJson;
}

interface AgeCurveJson {
  readonly condition: string;
  readonly testId: string;
  readonly source: CitationJson;
  readonly rows: readonly { readonly age: number; readonly prevalence: number }[];
}

export class Measurement {
  constructor(
    readonly value: number,
    readonly ciLow: number | null,
    readonly ciHigh: number | null,
    readonly effectiveN: number,
  ) {}

  static fromJson(json: MeasurementJson): Measurement {
    return new Measurement(json.value, json.ciLow, json.ciHigh, json.effectiveN);
  }

  evidence(): Evidence {
    return new Evidence(this.value, this.effectiveN);
  }
}

export class TestProfile {
  constructor(
    readonly id: string,
    readonly name: string,
    readonly shortName: string,
    readonly condition: string,
    readonly sensitivity: Measurement,
    readonly specificity: Measurement,
    readonly prevalence: number,
    readonly prevalenceNote: string,
    readonly source: CitationJson | null,
  ) {}

  static fromJson(json: TestJson): TestProfile {
    return new TestProfile(
      json.id,
      json.name,
      json.shortName,
      json.condition,
      Measurement.fromJson(json.sensitivity),
      Measurement.fromJson(json.specificity),
      json.prevalence,
      json.prevalenceNote,
      json.source,
    );
  }

  scenario(): Scenario {
    return new Scenario({
      prevalence: this.prevalence,
      sensitivity: this.sensitivity.value,
      specificity: this.specificity.value,
    });
  }

  uncertainty(): TestUncertainty {
    return new TestUncertainty(this.sensitivity.evidence(), this.specificity.evidence());
  }
}

export interface AgePoint {
  readonly age: number;
  readonly prevalence: number;
}

export class AgeCurve {
  constructor(
    readonly condition: string,
    readonly testId: string,
    readonly source: CitationJson,
    readonly points: readonly AgePoint[],
  ) {
    if (points.length < 2) {
      throw new RangeError('age curve needs at least two points');
    }
    if (points.some((point, index) => index > 0 && point.prevalence < (points[index - 1] as AgePoint).prevalence)) {
      throw new RangeError('age curve must not decrease');
    }
  }

  static fromJson(json: AgeCurveJson): AgeCurve {
    return new AgeCurve(json.condition, json.testId, json.source, json.rows);
  }

  get ageRange(): readonly [number, number] {
    return [this.first.age, this.last.age];
  }

  prevalenceAt(age: number): number {
    const clamped = Math.min(Math.max(age, this.first.age), this.last.age);
    const upperIndex = this.points.findIndex((point) => point.age >= clamped);
    const upper = this.points[upperIndex] ?? this.last;
    const lower = this.points[Math.max(upperIndex - 1, 0)] ?? this.first;
    const weight = upper.age === lower.age ? 0 : (clamped - lower.age) / (upper.age - lower.age);
    return lower.prevalence + weight * (upper.prevalence - lower.prevalence);
  }

  covers(prevalence: number): boolean {
    return prevalence >= this.first.prevalence && prevalence <= this.last.prevalence;
  }

  ageAt(prevalence: number): number {
    const clamped = Math.min(Math.max(prevalence, this.first.prevalence), this.last.prevalence);
    const upperIndex = this.points.findIndex((point) => point.prevalence >= clamped);
    const upper = this.points[upperIndex] ?? this.last;
    const lower = this.points[Math.max(upperIndex - 1, 0)] ?? this.first;
    const span = upper.prevalence - lower.prevalence;
    const weight = span === 0 ? 0 : (clamped - lower.prevalence) / span;
    return lower.age + weight * (upper.age - lower.age);
  }

  private get first(): AgePoint {
    return this.points[0] as AgePoint;
  }

  private get last(): AgePoint {
    return this.points[this.points.length - 1] as AgePoint;
  }
}

export const HYPOTHETICAL_TEST = new TestProfile(
  'hypothetical',
  'Умовний тест «точний на 99%»',
  'Тест 99%',
  'рідкісна хвороба',
  new Measurement(0.99, null, null, 1000),
  new Measurement(0.99, null, null, 1000),
  0.001,
  'умовна хвороба, яка трапляється в 1 людини з 1000',
  null,
);

export class Catalog {
  constructor(
    readonly tests: readonly TestProfile[],
    readonly ageCurve: AgeCurve,
  ) {}

  static async load(baseUrl: string): Promise<Catalog> {
    const [testsJson, ageJson] = await Promise.all([
      fetchJson<{ tests: TestJson[] }>(`${baseUrl}data/tests.json`),
      fetchJson<AgeCurveJson>(`${baseUrl}data/prevalence_by_age.json`),
    ]);
    return new Catalog([HYPOTHETICAL_TEST, ...testsJson.tests.map(TestProfile.fromJson)], AgeCurve.fromJson(ageJson));
  }

  test(id: string): TestProfile {
    const match = this.tests.find((test) => test.id === id);
    if (match === undefined) {
      throw new RangeError(`unknown test ${id}`);
    }
    return match;
  }

  has(id: string): boolean {
    return this.tests.some((test) => test.id === id);
  }
}

async function fetchJson<T>(url: string): Promise<T> {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`failed to load ${url}: ${response.status}`);
  }
  return (await response.json()) as T;
}
