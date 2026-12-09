export class Probability {
  static assert(value: number, name: string): number {
    if (!Number.isFinite(value) || value < 0 || value > 1) {
      throw new RangeError(`${name} must be within [0, 1], got ${value}`);
    }
    return value;
  }

  static share(part: number, whole: number): number {
    return whole === 0 ? 0 : part / whole;
  }
}
