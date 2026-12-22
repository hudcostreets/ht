/**
 * FIFO queues with a minimum headway between departures and (optionally) periodic service windows, solved for the
 * periodic steady state. Models e.g. a pen that releases bikes at N/min while open, or a merge that admits one car
 * per gap.
 */

const { ceil, floor } = Math

export type Window = { open: number, close: number }

export type FifoOptions = {
  /** Arrival times within one period, sorted, in `[0, period)`. */
  arrivals: number[]
  /** Minimum time between consecutive departures. */
  headway: number
  /** Scene period; arrivals repeat every `period`. */
  period: number
  /** Departures only happen in `[open, close)` (mod `period`). Default: always open. */
  window?: Window
  /** Up to this many depart together (once per `headway`), if they've arrived by then. Default 1. */
  batch?: number
  /** Unrolled periods used to reach steady state. */
  warmup?: number
}

export type Fifo = {
  /** Departure (service start) time for each arrival; may exceed `period` (it's the arrival's own cycle). */
  departs: number[]
  /**
   * How many are waiting ahead at arrival, counting from the start of the current backlog (0 = arrived to an empty
   * queue). Arrivals keep this slot until they depart (no shuffling forward), as in a pen.
   */
  slots: number[]
  /** Departure − arrival. */
  waits: number[]
}

/** Earliest `t' ≥ t` inside `window` (mod `period`), leaving room for nothing beyond `close`. */
export function nextOpen(t: number, window: Window, period: number): number {
  const { open, close } = window
  const k = floor((t - open) / period)
  const base = open + k * period
  if (t < base + (close - open)) return t
  return open + (k + 1) * period
}

export function fifo({ arrivals, headway, period, window, batch = 1, warmup = 4 }: FifoOptions): Fifo {
  const n = arrivals.length
  if (!n) return { departs: [], slots: [], waits: [] }
  for (let i = 1; i < n; i++) {
    if (arrivals[i] < arrivals[i - 1]) throw new Error('fifo: arrivals must be sorted')
  }
  if (window) {
    const capacity = ceil((window.close - window.open) / headway) * batch
    if (capacity < n) {
      throw new Error(`fifo: window admits ${capacity} per period, but ${n} arrive (queue grows without bound)`)
    }
  }
  const departs: number[] = []
  const slots: number[] = []
  let prevDepart = -Infinity
  let prevSlot = -1
  let fill = 0
  for (let p = 0; p < warmup; p++) {
    for (let i = 0; i < n; i++) {
      const a = arrivals[i] + p * period
      let d: number
      if (fill && fill < batch && a <= prevDepart) {
        d = prevDepart
        fill++
      } else {
        d = Math.max(a, prevDepart + headway)
        if (window) d = nextOpen(d, window, period)
        fill = 1
      }
      const slot = a >= prevDepart ? 0 : prevSlot + 1
      prevDepart = d
      prevSlot = slot
      if (p === warmup - 1) {
        departs.push(d - p * period)
        slots.push(slot)
      }
    }
  }
  return { departs, slots, waits: departs.map((d, i) => d - arrivals[i]) }
}

/**
 * How many are ahead of member `j` while it waits in line, as steps `[t, n]`: `[arrivals[j], n0]`, then one step per
 * departure ahead of it, down to `[t, 0]` (it's at the head). `leaves` is when each member leaves the head of the line,
 * in FIFO order, in its own cycle (as `Fifo.departs`); members of earlier periods are ahead of this period's.
 */
export function ahead(arrivals: number[], leaves: number[], period: number, j: number): [number, number][] {
  const n = arrivals.length
  const a = arrivals[j]
  const ts: number[] = []
  for (let k = 1; ; k++) {
    if (k > 8 * n) throw new Error(`ahead: line never clears ahead of ${j}`)
    const i = j - k
    const t = leaves[((i % n) + n) % n] + floor(i / n) * period
    // FIFO: leave times decrease going forward in line, so everyone further ahead left before `a` too.
    if (t <= a) break
    ts.push(t)
  }
  ts.sort((x, y) => x - y)
  return [[a, ts.length], ...ts.map((t, k): [number, number] => [t, ts.length - 1 - k])]
}
