import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Clock } from './clock'

/** Drives the clock's `requestAnimationFrame` loop by hand, a frame per `frames()` step, 100ms apart. */
let callbacks: FrameRequestCallback[] = []
let now = 0
beforeEach(() => {
  callbacks = []
  now = 0
  vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => callbacks.push(cb))
  vi.stubGlobal('cancelAnimationFrame', () => { callbacks = [] })
})
afterEach(() => { vi.unstubAllGlobals() })

function frames(n: number) {
  for (let i = 0; i < n; i++) {
    const cbs = callbacks
    callbacks = []
    cbs.forEach(cb => cb(now))
    now += 100
  }
}

/** A clock at `t`, moving 1 unit per 100ms frame, with a subscriber (so it ticks). */
function clockAt(t: number, stops: number[]) {
  const clock = new Clock({ period: 60, t, speed: 10 })
  clock.subscribe(() => {})
  clock.setStops(stops)
  return clock
}

const state = ({ t, playing }: Clock) => ({ t, playing })

describe('Clock stops', () => {
  it('pauses exactly at each stop, and plays on past it', () => {
    const clock = clockAt(43.5, [45, 48])
    clock.play()
    frames(4)
    expect(state(clock)).toEqual({ t: 45, playing: false })
    frames(3)
    expect(state(clock)).toEqual({ t: 45, playing: false })
    clock.play()
    frames(10)
    expect(state(clock)).toEqual({ t: 48, playing: false })
  })

  it('stops across the wrap', () => {
    const clock = clockAt(58.5, [1])
    clock.play()
    frames(5)
    expect(state(clock)).toEqual({ t: 1, playing: false })
  })

  it('runs freely without stops', () => {
    const clock = clockAt(58.5, [])
    clock.play()
    frames(5)
    expect(state(clock)).toEqual({ t: 2.5, playing: true })
  })
})
