// Timeline: keeps the current step of a lesson and tells listeners when it changes.
//
// Core module: imports nothing, does not touch the DOM and knows nothing about structure types.
//
// Events (EventTarget):
//   "step"        detail: { index, total, step, prev }   prev is the step shown before this one
//   "play-state"  detail: { playing, speed }
//
//   const t = new Timeline(lesson.steps);
//   t.addEventListener("step", (e) => console.log(e.detail.index));
//   t.go(0);

/** Delay between steps at speed 1×, in milliseconds. */
export const BASE_DELAY_MS = 1200;

export class Timeline extends EventTarget {
  constructor(steps) {
    super();
    if (!Array.isArray(steps) || steps.length === 0) {
      throw new TypeError("Timeline: steps must be a non-empty array");
    }
    this.steps = steps;
    this.index = 0;
    this.speed = 1;
    this.playing = false;
    this._timer = null;
  }

  get total() {
    return this.steps.length;
  }

  get atStart() {
    return this.index === 0;
  }

  get atEnd() {
    return this.index === this.total - 1;
  }

  /** Show step n (0-based). Out-of-range values are clamped, so go(999) shows the last step. */
  go(n) {
    const prev = this.steps[this.index];
    const target = Number.isFinite(n) ? Math.trunc(n) : 0;
    this.index = Math.max(0, Math.min(this.total - 1, target));
    this.dispatchEvent(new CustomEvent("step", {
      detail: { index: this.index, total: this.total, step: this.steps[this.index], prev },
    }));
    if (this.playing) {
      // A manual jump while playing restarts the countdown; playback stops on the last step.
      clearTimeout(this._timer);
      if (this.atEnd) this.pause();
      else this._schedule();
    }
  }

  next() { this.go(this.index + 1); }
  prev() { this.go(this.index - 1); }
  first() { this.go(0); }
  last() { this.go(this.total - 1); }

  /** Start playback. Pressing play on the last step starts again from the first one. */
  play(speed = this.speed) {
    this.speed = validSpeed(speed, this.speed);
    if (this.atEnd) this.first();
    clearTimeout(this._timer);
    this.playing = true;
    this._schedule();
    this._emitPlayState();
  }

  pause() {
    if (!this.playing) return;
    clearTimeout(this._timer);
    this._timer = null;
    this.playing = false;
    this._emitPlayState();
  }

  toggle() {
    if (this.playing) this.pause();
    else this.play();
  }

  /** Change speed (0.5, 1, 2 …). Takes effect immediately if playing. */
  setSpeed(speed) {
    this.speed = validSpeed(speed, this.speed);
    if (this.playing) {
      clearTimeout(this._timer);
      this._schedule();
    }
    this._emitPlayState();
  }

  /** Stop timers; call before throwing the timeline away. */
  destroy() {
    this.pause();
  }

  _schedule() {
    this._timer = setTimeout(() => this.next(), BASE_DELAY_MS / this.speed);
  }

  _emitPlayState() {
    this.dispatchEvent(new CustomEvent("play-state", {
      detail: { playing: this.playing, speed: this.speed },
    }));
  }
}

function validSpeed(speed, fallback) {
  return Number.isFinite(speed) && speed > 0 ? speed : fallback;
}
