import { describe, expect, it } from 'vitest'
import { follow } from './follow'
import { Frame } from './frame'
import { slot } from './grid'
import { Path } from './path'
import { Motion, PL } from './pl'
import { ahead, fifo, nextOpen } from './queue'
import { Track } from './track'

const knots = (f: PL) => f.knots.map(({ t, v }) => [round(t), round(v)])
const round = (x: number) => Math.round(x * 1e6) / 1e6

describe('PL', () => {
  const f = new PL([{ t: 0, v: 0 }, { t: 10, v: 10 }, { t: 20, v: 10 }], { after: 1 })

  it('integrates and clamps exactly', () => {
    expect(f.integral(0, 20)).toBe(150)
    expect(f.integral(5, 25)).toBe(7.5 * 5 + 100 + 12.5 * 5)
    expect(f.clamp(2, 8, 0, 30).knots).toEqual([
      { t: 0, v: 2 }, { t: 2, v: 2 }, { t: 8, v: 8 }, { t: 30, v: 8 },
    ])
  })

  it('interpolates and extrapolates', () => {
    expect([-5, 0, 5, 10, 15, 20, 25].map(t => f.at(t))).toEqual([0, 0, 5, 10, 10, 10, 15])
  })

  it('reach (first time at a level)', () => {
    expect([0, 5, 10, 12, 30].map(y => f.reach(y))).toEqual([-Infinity, 5, 10, 22, 40])
    expect(new PL([{ t: 0, v: 0 }]).reach(1)).toBe(undefined)
  })

  it('min of crossing lines adds the crossing knot', () => {
    const a = PL.line(0, 0, 1), b = PL.line(0, 5, 0)
    expect(knots(PL.min([a, b], 0, 10))).toEqual([[0, 0], [5, 5], [10, 5]])
    expect(knots(PL.max([a, b], 0, 10))).toEqual([[0, 5], [5, 5], [10, 10]])
  })

  it('runningMin', () => {
    const g = new PL([{ t: 0, v: 3 }, { t: 2, v: 1 }, { t: 4, v: 5 }, { t: 6, v: -1 }])
    expect(knots(g.runningMin(0, 8))).toEqual([[0, 3], [2, 1], [5.333333, 1], [6, -1], [8, -1]])
  })
})

describe('Motion', () => {
  it('holds, moves at speed, arrives on time', () => {
    const m = new Motion(0).hold(2).go(10, 5).arrive(20, 10).arriveBy(30, 20, 10).done()
    expect(knots(m)).toEqual([[0, 0], [2, 0], [4, 10], [10, 20], [19, 20], [20, 30]])
  })
})

describe('follow', () => {
  // Leader parked at 0 until t=10, then 1/min; follower would arrive at 0 at t=5 at 2/min; gap 1.
  const leader = new Motion(-100, 0).hold(10).go(100, 1).done({ after: 1 })
  const free = PL.line(5, 0, 2)

  it('queues behind a parked leader, then trails it at its speed', () => {
    const u = follow(leader, { free, speed: 2, gap: 1, t0: 0, t1: 30 })
    // Free until reaching -1 (t=4.5), held there until the leader moves, then 1 behind at the leader's speed.
    expect(knots(u)).toEqual([[0, -10], [4.5, -1], [10, -1], [30, 19]])
  })

  it('resumes free speed once the leader is gone', () => {
    // Leader exits (jumps far ahead, i.e. stops constraining) at t=20
    const fast = new Motion(-100, 0).hold(10).go(10, 1).go(1000, 1000).done({ after: 1000 })
    const u = follow(fast, { free, speed: 2, gap: 1, t0: 0, t1: 30 })
    expect(knots(u)).toEqual([[0, -10], [4.5, -1], [10, -1], [20, 9], [30, 29]])
  })

  it('no leader → free', () => {
    expect(knots(follow(undefined, { free, speed: 2, gap: 1, t0: 0, t1: 10 }))).toEqual([[0, -10], [10, 10]])
  })
})

describe('fifo', () => {
  it('pen: arrivals every 4, released every .2 while open [0, 3)', () => {
    const arrivals = [...Array(15).keys()].map(i => i * 4)
    const { departs, slots } = fifo({ arrivals, headway: .2, period: 60, window: { open: 0, close: 3 } })
    // Bike 0 arrives as the pen opens, behind the 14 who arrived during the last hour.
    expect(departs.map(round)).toEqual([2.8, ...[...Array(14).keys()].map(i => round(60 + i * .2))])
    expect(slots).toEqual([14, ...[...Array(14).keys()]])
  })

  it('always-open server: waits only for headway', () => {
    const { departs, slots } = fifo({ arrivals: [0, .1, .5], headway: .3, period: 10 })
    // Each arrives to an empty queue (the one before has already started service)
    expect(departs.map(round)).toEqual([0, .3, .6])
    expect(slots).toEqual([0, 0, 0])
  })

  it('batches: up to 2 leave together, a batch every .4', () => {
    const arrivals = [...Array(15).keys()].map(i => i * 4)
    const { departs } = fifo({ arrivals, headway: .4, period: 60, batch: 2, window: { open: 0, close: 3 } })
    // The 14 waiting leave in 7 pairs (0, .4, …, 2.4); bike 0, arriving as the pen opens, leaves alone at 2.8.
    expect(departs.map(round)).toEqual([2.8, ...[...Array(14).keys()].map(i => round(60 + Math.floor(i / 2) * .4))])
  })

  it('ahead: who is still in line, at each departure ahead', () => {
    const arrivals = [...Array(15).keys()].map(i => i * 4)
    const { departs } = fifo({ arrivals, headway: .2, period: 60, window: { open: 0, close: 3 } })
    // Bike 0 arrives as the pen opens, behind the 14 from the last hour; the first of those leaves as it arrives, the
    // rest every .2.
    expect(ahead(arrivals, departs, 60, 0).map(([t, n]) => [round(t), n])).toEqual([
      [0, 13], ...[...Array(13).keys()].map(i => [round((i + 1) * .2), 12 - i]),
    ])
    // Bike 3 (arrives at 12) has bikes 1 and 2 ahead of it.
    expect(ahead(arrivals, departs, 60, 3).map(([t, n]) => [round(t), n])).toEqual([[12, 2], [60, 1], [60.2, 0]])
    // Bike 1 arrives to an empty pen.
    expect(ahead(arrivals, departs, 60, 1)).toEqual([[4, 0]])
  })

  it('rejects an unstable queue', () => {
    expect(() => fifo({ arrivals: [0, 1, 2], headway: 1, period: 10, window: { open: 0, close: 1 } }))
      .toThrow('fifo: window admits 1 per period, but 3 arrive (queue grows without bound)')
  })

  it('nextOpen', () => {
    const w = { open: 0, close: 3 }
    expect([-1, 0, 2.9, 3, 59, 61].map(t => nextOpen(t, w, 60))).toEqual([0, 0, 2.9, 60, 60, 61])
  })
})

describe('Track', () => {
  const tr = new Track([
    { t: 10, s: { x: 0, phase: 'a' } },
    { t: 20, s: { x: 10, phase: 'b' } },
    { t: 80, s: { x: 70, phase: 'c' } },
  ])

  it('lerps numbers, holds the rest, undefined outside [start, end)', () => {
    expect([5, 10, 15, 20, 50, 80].map(t => tr.at(t))).toEqual([
      undefined,
      { x: 0, phase: 'a' },
      { x: 5, phase: 'a' },
      { x: 10, phase: 'b' },
      { x: 40, phase: 'b' },
      undefined,
    ])
  })

  it('instancesAt: a lifecycle longer than the period shows up twice', () => {
    expect(tr.instancesAt(15, 60)).toEqual([
      { k: 0, s: { x: 5, phase: 'a' } },
      { k: 1, s: { x: 65, phase: 'b' } },
    ])
    expect(tr.instancesAt(5, 60)).toEqual([{ k: 1, s: { x: 55, phase: 'b' } }])
  })
})

describe('Path', () => {
  const path = new Path([
    { x: 0, y: 0, o: 0, name: 'start' },
    { x: 10, y: 0, o: 1, name: 'corner' },
    { x: 10, y: 10, o: 1, name: 'end' },
  ])

  it('arc length and lookup', () => {
    expect([path.length, path.s('corner')]).toEqual([20, 10])
    expect(path.at(5)).toEqual({ x: 5, y: 0, o: .5, name: 'start' })
  })

  it('compiles a motion into exact keyframes (incl. vertex passages)', () => {
    const m = new Motion(0).hold(1).go(20, 4).done()
    expect(path.compile(m, 0, 6).keys.map(({ t, s: { x, y, o } }) => [t, x, y, o])).toEqual([
      [0, 0, 0, 0],
      [1, 0, 0, 0],
      [3.5, 10, 0, 1],
      [6, 10, 10, 1],
    ])
  })
})

describe('Frame / grid', () => {
  it('west frame is east rotated 180°', () => {
    const e = Frame.east({ x: 100, y: 50 }), w = Frame.west({ x: 900, y: 50 })
    expect([e.toScreen(10, 5), w.toScreen(10, 5)]).toEqual([{ x: 110, y: 55 }, { x: 890, y: 45 }])
  })

  it('grid slots fill columns, then rows', () => {
    const g = { origin: { x: 0, y: 0 }, rows: 2, cols: 3, col: { x: 10, y: 0 }, row: { x: 0, y: 5 } }
    expect([0, 1, 2, 3, 5].map(i => slot(g, i))).toEqual([
      { x: 0, y: 0 }, { x: 10, y: 0 }, { x: 20, y: 0 }, { x: 0, y: 5 }, { x: 20, y: 5 },
    ])
    expect(() => slot(g, 6)).toThrow('Grid slot 6 out of range (2×3)')
  })

  it('snake grids run odd rows backwards', () => {
    const g = { origin: { x: 0, y: 0 }, rows: 2, cols: 3, col: { x: 10, y: 0 }, row: { x: 0, y: 5 }, order: 'snake' as const }
    expect([...Array(6).keys()].map(i => slot(g, i))).toEqual([
      { x: 0, y: 0 }, { x: 10, y: 0 }, { x: 20, y: 0 }, { x: 20, y: 5 }, { x: 10, y: 5 }, { x: 0, y: 5 },
    ])
  })
})
