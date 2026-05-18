import { Official } from './Official'
import { Tunnel, type TunnelConfig } from './Tunnel'
import { Direction, State } from './types'
import { XY } from "./XY"

export type SupportProps = {
  mph: number
}

export interface TunnelsConfig {
  eb: TunnelConfig
  wb: TunnelConfig
  sweep: SupportProps
  pace: SupportProps
}

export type VehicleI<Metadata = any> = {
  id: string
  type: 'bike' | 'car' | 'sweep' | 'pace'
  pos: XY & { state: State, opacity: number }
  dir: Direction
  metadata: Metadata
}

export class Tunnels {
  public eb: Tunnel
  public wb: Tunnel
  public sweep: Official
  public pace: Official

  constructor(config: TunnelsConfig) {
    this.eb = new Tunnel(config.eb)
    this.wb = new Tunnel(config.wb)
    const { eb, wb } = this
    this.sweep = new Official({
      eb, wb,
      role: 'sweep',
      mph: config.sweep.mph,
      startMin: eb.config.sweepStartMin,
      queueOrder: 1,
      sideStagingOffsetMul: 1,
    })
    this.pace = new Official({
      eb, wb,
      role: 'pace',
      mph: config.pace.mph,
      startMin: eb.config.paceStartMin,
      queueOrder: 2,
      sideStagingOffsetMul: 2,
    })
  }

  public get e(): Tunnel {
    return this.eb
  }

  public get w(): Tunnel {
    return this.wb
  }

  // Get all vehicles for rendering
  getAllVehicles(absMins: number): Array<VehicleI> {
    const { e, w, sweep, pace } = this
    return [
      ...e.allVehicles(absMins),
      ...w.allVehicles(absMins),
      {
        id: 'sweep', type: 'sweep',
        pos: sweep.getPos(absMins),
        dir: sweep.getPos(absMins).direction || 'east',
        metadata: {}
      },
      {
        id: 'pace', type: 'pace',
        pos: pace.getPos(absMins),
        dir: pace.getPos(absMins).direction || 'east',
        metadata: {}
      },
    ]
  }

  // Get current phase for each direction
  getPhases(absMins: number): { east: string, west: string } {
    const { e, w } = this
    const eastRelativeTime = e.relMins(absMins)
    const westRelativeTime = w.relMins(absMins)

    return {
      east: e.getPhase(eastRelativeTime),
      west: w.getPhase(westRelativeTime)
    }
  }

}
