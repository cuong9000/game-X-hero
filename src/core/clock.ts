export const SIMULATION_HZ = 30;
export const STEP_MS = 1000 / SIMULATION_HZ;
export function secondsToTicks(seconds: number): number {
  if (!Number.isFinite(seconds) || seconds < 0) throw new RangeError('invalid duration');
  const ticks = Math.max(1, Math.ceil(seconds * SIMULATION_HZ));
  if (!Number.isSafeInteger(ticks)) throw new RangeError('duration too large');
  return ticks;
}
export class GameClock {
  #tick = 0;
  #paused = false;
  get tick() { return this.#tick; }
  get seconds() { return this.#tick / SIMULATION_HZ; }
  get paused() { return this.#paused; }
  pause() { this.#paused = true; }
  resume() { this.#paused = false; }
  exportState() { return {tick:this.#tick, paused:this.#paused}; }
  /** Fresh instance only. */
  restoreState(state: {tick:number;paused:boolean}): void {
    if (this.#tick !== 0 || this.#paused || !Number.isSafeInteger(state.tick) || state.tick < 0 || typeof state.paused !== 'boolean') throw new Error('invalid clock restore');
    this.#tick=state.tick; this.#paused=state.paused;
  }
  advance(): boolean {
    if (this.#paused) return false;
    if (!Number.isSafeInteger(this.#tick + 1)) throw new RangeError('tick overflow');
    this.#tick++;
    return true;
  }
}
