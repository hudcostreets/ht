import { entries } from "@rdub/base"
import { describe, expect, it } from 'vitest'
import { Tunnels } from '../Tunnels'
import { Pos } from '../types'
import { TEST_CONFIG } from './fixture'

// Positions assume TEST_CONFIG (laneWidthPx=800, fadeDistPx=100,
// sideStagingOffsetPx=35). E/b R lane y=245, W/b R lane y=115.

describe('Vehicle Subclasses (Official)', () => {
  const tunnels = new Tunnels(TEST_CONFIG)
  const { sweep, pace } = tunnels

  function check(
    vehicle: { getPos: (mins: number) => Pos },
    min: number,
    expected: Partial<Pos>,
  ) {
    const pos = vehicle.getPos(min)
    entries(expected).forEach(([key, value]) => {
      if (key === 'x' || key === 'y') {
        expect(pos![key]).toBeCloseTo(value as number, 0)
      } else {
        expect(pos![key]).toBe(value)
      }
    })
  }

  // queuedCarWidthPx=30; sweep queueOrder=1 → 30px outside entrance;
  // pace queueOrder=2 → 60px outside entrance.
  // sweep sideStagingOffsetMul=1 → y offset 30; pace mul=2 → y offset 60.

  describe('Sweep', () => {
    // mph=12 → transit=10 min. E/b transit :50→:00. W/b transit :20→:30.

    it('exits E/b and crosses to W/b side staging', () => {
      check(sweep, 0, { state: 'exiting', x: 800, y: 245, opacity: 1 })
      check(sweep, 5, { state: 'queued', x: 835, y: 85, opacity: 1 })  // W/b side staging
    })

    it('sits at W/b side staging until just before pulse start (:15)', () => {
      check(sweep, 10, { state: 'queued', x: 835, y: 85 })
      check(sweep, 14, { state: 'queued', x: 835, y: 85 })  // hold position
    })

    it('drops to W/b lane-entrance staging when pen opens', () => {
      // moves from (835, 85) → (830, 115) over :14→:15
      check(sweep, 15, { state: 'queued', x: 830, y: 115 })  // W/b lane staging (sweep at queueOrder=1, 30px out)
    })

    it('dequeues from lane-entrance and embarks at :20', () => {
      check(sweep, 19, { state: 'dequeueing', x: 830, y: 115 })
      check(sweep, 20, { state: 'transiting', x: 800, y: 115 })
    })

    it('transits W/b to exit', () => {
      check(sweep, 25, { state: 'transiting', x: 400 })
      check(sweep, 30, { state: 'exiting', x: 0, y: 115 })
    })

    it('crosses to E/b side staging', () => {
      check(sweep, 35, { state: 'queued', x: -35, y: 275, opacity: 1 })  // E/b side staging (y=245+30)
    })

    it('drops to E/b lane-entrance staging when pen opens', () => {
      check(sweep, 44, { state: 'queued', x: -35, y: 275 })  // hold side staging
      check(sweep, 45, { state: 'queued', x: -30, y: 245 })  // E/b lane staging (30px outside)
    })

    it('dequeues from lane-entrance and embarks at :50', () => {
      check(sweep, 49, { state: 'dequeueing', x: -30, y: 245 })
      check(sweep, 50, { state: 'transiting', x: 0, y: 245 })
    })
  })

  describe('Pace', () => {
    // mph=24 → transit=5 min. E/b transit :55→:00. W/b transit :25→:30.

    it('exits E/b and crosses to W/b side staging', () => {
      check(pace, 0, { state: 'exiting', x: 800, y: 245 })
      check(pace, 5, { state: 'queued', x: 835, y: 55 })  // W/b side staging (y=115-60)
    })

    it('sits at W/b side staging until pen opens', () => {
      check(pace, 14, { state: 'queued', x: 835, y: 55 })
    })

    it('drops to W/b lane-entrance staging when pen opens', () => {
      check(pace, 15, { state: 'queued', x: 860, y: 115 })  // 60px outside (queueOrder=2)
    })

    it('dequeues at :24 and embarks at :25 (1 min after sweep)', () => {
      check(pace, 24, { state: 'dequeueing', x: 860, y: 115 })
      check(pace, 25, { state: 'transiting', x: 800, y: 115 })
    })

    it('transits W/b to exit', () => {
      check(pace, 27.5, { state: 'transiting', x: 400 })
      check(pace, 30, { state: 'exiting', x: 0 })
    })

    it('crosses to E/b side staging', () => {
      check(pace, 35, { state: 'queued', x: -35, y: 305 })  // E/b side staging (y=245+60)
    })

    it('drops to E/b lane-entrance staging when pen opens', () => {
      check(pace, 45, { state: 'queued', x: -60, y: 245 })  // 60px outside
    })

    it('dequeues at :54 and embarks at :55', () => {
      check(pace, 54, { state: 'dequeueing', x: -60, y: 245 })
      check(pace, 55, { state: 'transiting', x: 0, y: 245 })
    })

    it('opacity stays at 1 throughout the cycle', () => {
      for (const m of [0, 7, 15, 22, 30, 37, 45, 52]) {
        check(pace, m, { opacity: 1 })
      }
    })
  })
})
