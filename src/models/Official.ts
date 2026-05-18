import { LAYOUT } from "./Constants"
import { Tunnel } from "./Tunnel"
import { Pos } from "./types"
import { PartialPoints, Vehicle } from "./Vehicle"

export type Role = 'sweep' | 'pace'

export type Props = {
  eb: Tunnel
  wb: Tunnel
  role: Role
  mph: number
  /** Tunnel-relative minute the vehicle embarks (e.g. 5 for sweep, 10 for pace). */
  startMin: number
  /** How many R-lane-car-widths back from the entrance to sit during lane-entrance
   *  staging. 1 = front of the queue (sweep), 2 = one car back (pace), … */
  queueOrder: number
  /** Vertical-offset multiplier for side staging (off-lane). 1 = sweep (closest
   *  to lane), 2 = pace (further away). */
  sideStagingOffsetMul: number
}

/** Sweep van + Pace car are the same vehicle parameterized differently:
 *  speed, embarkation time, queue order, and side-staging offset. Both follow
 *  the same lifecycle around the cycle: side-staging → lane-entrance staging
 *  (when pen opens) → embark → transit → exit → cross to other tunnel. */
export class Official extends Vehicle {
  public eb: Tunnel
  public wb: Tunnel
  public role: Role
  public mph: number
  public startMin: number
  public queueOrder: number
  public sideStagingOffsetMul: number

  constructor({ eb, wb, role, mph, startMin, queueOrder, sideStagingOffsetMul }: Props) {
    super({ tunnel: eb, laneId: 'R', id: role, spawnMin: 0 })
    this.eb = eb
    this.wb = wb
    this.role = role
    this.mph = mph
    this.startMin = startMin
    this.queueOrder = queueOrder
    this.sideStagingOffsetMul = sideStagingOffsetMul
  }

  get exitingMph(): number {
    return this.mph
  }

  get transitingMins(): number {
    return (this.eb.config.lengthMi / this.mph) * 60
  }

  get _points(): PartialPoints {
    const currentWidth = typeof window !== 'undefined' ? window.innerWidth : 0
    if (this._lastViewportWidth !== undefined && this._lastViewportWidth !== currentWidth) {
      this._pos = undefined
      this._normalized = false
      this.__points = undefined
    }
    this._lastViewportWidth = currentWidth

    const { eb, wb, transitingMins, startMin, queueOrder, sideStagingOffsetMul } = this
    const { officialResetMins, queuedCarWidthPx } = eb.config

    const verticalOffset = LAYOUT.STAGING_VERTICAL_OFFSET * sideStagingOffsetMul
    const sideXOffset = LAYOUT.SWEEP_STAGING_OFFSET
    const laneXOffset = queuedCarWidthPx * queueOrder

    // Off-lane staging (used while the OTHER tunnel is in its bike pulse).
    const ebSideStaging = { x: eb.r.entrance.x - sideXOffset, y: eb.r.entrance.y + verticalOffset }
    const wbSideStaging = { x: wb.r.entrance.x + sideXOffset, y: wb.r.entrance.y - verticalOffset }

    // Lane-entrance staging (used during this tunnel's bike pulse).
    const ebLaneStaging = { x: eb.r.entrance.x - laneXOffset, y: eb.r.entrance.y }
    const wbLaneStaging = { x: wb.r.entrance.x + laneXOffset, y: wb.r.entrance.y }

    const ePulseStart = eb.offset
    const wPulseStart = wb.offset

    const eTransitingMin = ePulseStart + startMin
    const eExitingMin = eTransitingMin + transitingMins
    const wStageMin = eExitingMin + officialResetMins
    const wTransitingMin = wPulseStart + startMin
    const wExitingMin = wTransitingMin + transitingMins
    const eStageMin = wExitingMin + officialResetMins

    return [
      // E/b lifecycle leading into transit
      { min: ePulseStart - 1, val: { ...ebSideStaging, state: 'queued', opacity: 1, direction: 'east' } },
      { min: ePulseStart, val: { ...ebLaneStaging, state: 'queued', direction: 'east' } },
      { min: eTransitingMin - 1, val: { ...ebLaneStaging, state: 'dequeueing' } },
      { min: eTransitingMin, val: { x: eb.r.entrance.x, y: eb.r.entrance.y, state: 'transiting' } },
      { min: eExitingMin, val: { x: eb.r.exit.x, state: 'exiting' } },

      // Cross to W/b
      { min: wStageMin, val: { ...wbSideStaging, state: 'queued', direction: 'west' } },
      { min: wPulseStart - 1, val: { ...wbSideStaging, state: 'queued' } },
      { min: wPulseStart, val: { ...wbLaneStaging, state: 'queued' } },
      { min: wTransitingMin - 1, val: { ...wbLaneStaging, state: 'dequeueing' } },
      { min: wTransitingMin, val: { x: wb.r.entrance.x, y: wb.r.entrance.y, state: 'transiting' } },
      { min: wExitingMin, val: { x: wb.r.exit.x, state: 'exiting' } },

      // Cross back to E/b
      { min: eStageMin, val: { ...ebSideStaging, state: 'queued', direction: 'east' } },
    ]
  }

  getPos(absMins: number): Pos {
    return this.pos.at(absMins)
  }
}
