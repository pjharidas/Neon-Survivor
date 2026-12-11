export interface RngSource {
  next(): number;
  range(min: number, max: number): number;
  int(minInclusive: number, maxExclusive: number): number;
}

export class SeededRng implements RngSource {
  private state: number;

  public constructor(seed = 0x5f3759df) {
    this.state = seed >>> 0 || 1;
  }

  public next(): number {
    let x = this.state;
    x ^= x << 13;
    x ^= x >>> 17;
    x ^= x << 5;
    this.state = x >>> 0;
    return this.state / 0x100000000;
  }

  public range(min: number, max: number): number {
    return min + (max - min) * this.next();
  }

  public int(minInclusive: number, maxExclusive: number): number {
    return Math.floor(this.range(minInclusive, maxExclusive));
  }
}
