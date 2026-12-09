const UINT32 = 4294967296;

export class Random {
  private state: number;

  constructor(seed: number) {
    this.state = seed >>> 0;
  }

  next(): number {
    this.state = (this.state + 0x6d2b79f5) >>> 0;
    let mixed = this.state;
    mixed = Math.imul(mixed ^ (mixed >>> 15), mixed | 1);
    mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61);
    return ((mixed ^ (mixed >>> 14)) >>> 0) / UINT32;
  }

  normal(): number {
    const radius = Math.sqrt(-2 * Math.log(1 - this.next()));
    return radius * Math.cos(2 * Math.PI * this.next());
  }

  gamma(shape: number): number {
    if (shape < 1) {
      return this.gamma(shape + 1) * Math.pow(this.next(), 1 / shape);
    }
    const offset = shape - 1 / 3;
    const scale = 1 / Math.sqrt(9 * offset);
    for (;;) {
      const normal = this.normal();
      const cube = Math.pow(1 + scale * normal, 3);
      if (cube > 0 && Math.log(this.next()) < 0.5 * normal * normal + offset - offset * cube + offset * Math.log(cube)) {
        return offset * cube;
      }
    }
  }

  beta(alpha: number, beta: number): number {
    const left = this.gamma(alpha);
    return left / (left + this.gamma(beta));
  }

  permutation(size: number): number[] {
    const items = Array.from({ length: size }, (_, index) => index);
    for (let index = size - 1; index > 0; index -= 1) {
      const swapWith = Math.floor(this.next() * (index + 1));
      [items[index], items[swapWith]] = [items[swapWith] as number, items[index] as number];
    }
    return items;
  }
}
