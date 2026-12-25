/**
 * `Clock`: virtual time for a looping scene, as an external store (subscribe / getSnapshot), so React components can
 * subscribe to just the slice they render (see `useClock`) instead of re-rendering a whole tree every frame.
 *
 * Time runs in scene units (e.g. minutes) at `speed` units per real second, wrapping at `period`. `seek(t, {tween})`
 * glides to a target over a short real-time duration (shortest way around the loop). With `setStops`, playback pauses
 * on reaching each stop (exactly at it), and resumes past it on `play`.
 */

export type ClockState = {
  t: number
  playing: boolean
  speed: number
}

export type ClockOptions = Partial<ClockState> & {
  period: number
  /** Real seconds for a tweened seek. */
  tweenSecs?: number
}

type Tween = { from: number, delta: number, start: number, dur: number }

const mod = (x: number, m: number) => ((x % m) + m) % m

export class Clock {
  readonly period: number
  readonly tweenSecs: number
  private state: ClockState
  private listeners = new Set<() => void>()
  private frame?: number
  private last?: number
  private tween?: Tween
  private stops: number[] = []

  constructor({ period, t = 0, playing = false, speed = 1, tweenSecs = 0.15 }: ClockOptions) {
    this.period = period
    this.tweenSecs = tweenSecs
    this.state = { t: mod(t, period), playing, speed }
  }

  get snapshot(): ClockState { return this.state }
  get t(): number { return this.state.t }
  get playing(): boolean { return this.state.playing }
  get speed(): number { return this.state.speed }

  subscribe = (fn: () => void): (() => void) => {
    this.listeners.add(fn)
    this.sync()
    return () => {
      this.listeners.delete(fn)
      this.sync()
    }
  }

  getSnapshot = (): ClockState => this.state

  private set(patch: Partial<ClockState>) {
    this.state = { ...this.state, ...patch }
    if (patch.t !== undefined) this.state.t = mod(patch.t, this.period)
    for (const fn of this.listeners) fn()
    this.sync()
  }

  play() { if (!this.state.playing) { this.tween = undefined; this.set({ playing: true }) } }
  pause() { if (this.state.playing) this.set({ playing: false }) }
  toggle() { if (this.state.playing) this.pause(); else this.play() }
  setSpeed(speed: number) { this.set({ speed }) }
  /** Times (wrapped into the period) at which playback pauses; `[]` for none. */
  setStops(stops: number[]) { this.stops = stops.map(s => mod(s, this.period)) }

  /** The first stop in `(t, t + dt]`, as `t` plus how far ahead it is. */
  private stopWithin(t: number, dt: number): number | undefined {
    let best: number | undefined
    for (const s of this.stops) {
      const d = mod(s - t, this.period)
      if (d > 0 && d <= dt && (best === undefined || d < best)) best = d
    }
    return best === undefined ? undefined : t + best
  }

  seek(t: number, { tween = false }: { tween?: boolean } = {}) {
    if (!tween || this.tweenSecs <= 0) {
      this.tween = undefined
      this.set({ t })
      return
    }
    const { period } = this
    // Repeated steps should seek relative to `target` (where an in-flight tween is headed), not `t`.
    const from = this.state.t
    let delta = mod(t - from, period)
    if (delta > period / 2) delta -= period
    this.tween = { from, delta, start: performance.now(), dur: this.tweenSecs * 1000 }
    this.sync()
  }

  /** Where time is headed: an in-flight tween's target, else the current time. */
  get target(): number {
    const { tween } = this
    return tween ? mod(tween.from + tween.delta, this.period) : this.state.t
  }

  private sync() {
    const active = this.listeners.size > 0 && (this.state.playing || !!this.tween)
    if (active && this.frame === undefined) {
      this.last = undefined
      this.frame = requestAnimationFrame(this.tick)
    } else if (!active && this.frame !== undefined) {
      cancelAnimationFrame(this.frame)
      this.frame = undefined
    }
  }

  private tick = (now: number) => {
    this.frame = undefined
    const { tween } = this
    if (tween) {
      const f = Math.min(1, (now - tween.start) / tween.dur)
      const eased = 1 - (1 - f) * (1 - f)
      if (f >= 1) this.tween = undefined
      this.set({ t: tween.from + tween.delta * eased })
    } else if (this.state.playing) {
      // Cap the step, so returning to a background tab doesn't leap.
      const dt = this.last === undefined ? 0 : Math.min(0.1, (now - this.last) / 1000)
      const step = dt * this.state.speed
      const stop = this.stopWithin(this.state.t, step)
      this.set(stop === undefined ? { t: this.state.t + step } : { t: stop, playing: false })
    }
    this.last = now
    this.sync()
  }
}
