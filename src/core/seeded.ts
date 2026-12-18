/** Versioned, deterministic, non-cryptographic PRNG. All uint32 seeds are valid. */
export interface RngState { readonly algorithm: 'mulberry32-v1'; readonly state: number; }
const RANGE = 0x100000000;
function uint32(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0 && value < RANGE;
}
export class SeededRng {
  #state: number;
  constructor(seed: number) {
    if (!uint32(seed)) throw new RangeError('invalid uint32 seed');
    this.#state = seed >>> 0;
  }
  nextUint32(): number {
    this.#state = (this.#state + 0x6D2B79F5) >>> 0;
    let t = this.#state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return (t ^ (t >>> 14)) >>> 0;
  }
  /** [0, 1), 32-bit resolution. */
  float(): number { return this.nextUint32() / RANGE; }
  /** Inclusive bounds, rejection sampling avoids modulo bias. */
  integer(min: number, max: number): number {
    const span = max - min + 1;
    if (!Number.isSafeInteger(min) || !Number.isSafeInteger(max) || !Number.isSafeInteger(span) || span < 1 || span > RANGE) throw new RangeError('invalid integer range');
    if (span === 1) return min;
    const limit = RANGE - RANGE % span;
    let draw: number;
    do { draw = this.nextUint32(); } while (draw >= limit);
    return min + draw % span;
  }
  probability(p: number): boolean {
    if (!Number.isFinite(p) || p < 0 || p > 1) throw new RangeError('invalid probability');
    return p === 1 || (p !== 0 && this.float() < p);
  }
  /** Nonnegative integer weights, exact integer sampling; zero weights never selected. */
  weighted<T>(entries: readonly { readonly value: T; readonly weight: number }[]): T {
    let total = 0;
    for (const e of entries) {
      if (!Number.isSafeInteger(e.weight) || e.weight < 0 || total + e.weight > RANGE) throw new RangeError('invalid weight');
      total += e.weight;
    }
    if (total === 0) throw new RangeError('empty weight distribution');
    let ticket = this.integer(1, total);
    for (const e of entries) { ticket -= e.weight; if (ticket <= 0) return e.value; }
    throw new Error('unreachable weight distribution');
  }
  /** Generic base + count dice of 1..sides; not a Warcraft III damage formula. */
  damageDice(base: number, count: number, sides: number): number {
    if (!Number.isSafeInteger(base) || !Number.isSafeInteger(count) || count < 0 || count > 4096 || !Number.isSafeInteger(sides) || sides < 1 || sides > RANGE || !Number.isSafeInteger(base + count * sides)) throw new RangeError('invalid dice');
    let total = base;
    for (let i = 0; i < count; i++) total += this.integer(1, sides);
    return total;
  }
  exportState(): RngState { return Object.freeze({algorithm:'mulberry32-v1', state:this.#state}); }
  restoreState(value: unknown): void {
    if (typeof value !== 'object' || value === null || !('algorithm' in value) || value.algorithm !== 'mulberry32-v1' || !('state' in value) || !uint32(value.state)) throw new RangeError('invalid RNG state');
    this.#state = value.state >>> 0;
  }
}
