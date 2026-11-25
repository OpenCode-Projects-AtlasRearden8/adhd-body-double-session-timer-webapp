
export const TIMER_STATE = Object.freeze({
  IDLE: "idle",
  RUNNING: "running",
  PAUSED: "paused",
  COMPLETE: "complete",
});

export class CountdownTimer {
  #durationMs;
  #remainingMs;
  #state = TIMER_STATE.IDLE;
  #lastTickAt = 0;
  #now;

  constructor(durationMs, { now = () => Date.now() } = {}) {
    if (!Number.isFinite(durationMs) || durationMs <= 0) {
      throw new RangeError("durationMs must be a positive number");
    }

    this.#durationMs = durationMs;
    this.#remainingMs = durationMs;
    this.#now = now;
  }

  get durationMs() {
    return this.#durationMs;
  }

  get state() {
    return this.#state;
  }

  get remainingMs() {
    return this.#remainingMs;
  }

  start() {
    if (this.#state === TIMER_STATE.COMPLETE) {
      return this.getSnapshot();
    }

    if (this.#state === TIMER_STATE.IDLE) {
      this.#remainingMs = this.#durationMs;
    }

    if (this.#state !== TIMER_STATE.RUNNING) {
      this.#lastTickAt = this.#now();
      this.#state = TIMER_STATE.RUNNING;
    }

    return this.getSnapshot();
  }

  pause() {
    if (this.#state !== TIMER_STATE.RUNNING) {
      return this.getSnapshot();
    }

    this.#syncClock();
    if (this.#state === TIMER_STATE.RUNNING) {
      this.#state = TIMER_STATE.PAUSED;
    }

    return this.getSnapshot();
  }

  resume() {
    if (this.#state !== TIMER_STATE.PAUSED) {
      return this.getSnapshot();
    }

    this.#lastTickAt = this.#now();
    this.#state = TIMER_STATE.RUNNING;
    return this.getSnapshot();
  }

  tick() {
    if (this.#state === TIMER_STATE.RUNNING) {
      this.#syncClock();
    }

    return this.getSnapshot();
  }

  getSnapshot() {
    const elapsedMs = this.#durationMs - this.#remainingMs;
    const progress = Math.min(1, Math.max(0, elapsedMs / this.#durationMs));

    return Object.freeze({
      state: this.#state,
      durationMs: this.#durationMs,
      remainingMs: this.#remainingMs,
      elapsedMs,
      progress,
      isComplete: this.#state === TIMER_STATE.COMPLETE,
    });
  }

  #syncClock() {
    const currentTime = this.#now();
    const delta = Math.max(0, currentTime - this.#lastTickAt);

    if (delta > 0) {
      this.#remainingMs = Math.max(0, this.#remainingMs - delta);
      this.#lastTickAt = currentTime;
    }

    if (this.#remainingMs === 0) {
      this.#state = TIMER_STATE.COMPLETE;
    }
  }
}

export function formatTime(remainingMs) {
  const safeMs = Number.isFinite(remainingMs) ? Math.max(0, remainingMs) : 0;
  const totalSeconds = Math.ceil(safeMs / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;

  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}
