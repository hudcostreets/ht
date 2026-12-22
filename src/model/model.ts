import { type Config, DEFAULT_CONFIG, type Dir } from './config'
import { type Layout } from './layout'
import { official } from './officials'
import { Tunnel } from './tunnel'
import type { Vehicle, VState } from './types'

export type Live = { id: string, kind: Vehicle['kind'], s: VState, vehicle: Vehicle }

/** Both directions, plus the sweep and pace vehicles they share. Pure function of (config, layout). */
export class Model {
  readonly cfg: Config
  readonly lay: Layout
  readonly eb: Tunnel
  readonly wb: Tunnel
  readonly sweep: Vehicle
  readonly pace: Vehicle
  readonly vehicles: Vehicle[]

  constructor(lay: Layout, cfg: Config = DEFAULT_CONFIG) {
    this.cfg = cfg
    this.lay = lay
    this.eb = new Tunnel('eb', cfg, lay)
    this.wb = new Tunnel('wb', cfg, lay)
    this.sweep = official('sweep', this.eb, this.wb)
    this.pace = official('pace', this.eb, this.wb)
    this.vehicles = [...this.wb.vehicles, ...this.eb.vehicles, this.sweep, this.pace]
  }

  tunnel(dir: Dir): Tunnel {
    return dir === 'eb' ? this.eb : this.wb
  }

  /** Every vehicle on screen at clock time `t` (a long-lived vehicle can appear twice: this hour's and last hour's). */
  live(t: number): Live[] {
    const { period } = this.cfg
    const out: Live[] = []
    for (const vehicle of this.vehicles) {
      for (const { k, s } of vehicle.track.instancesAt(t, period)) {
        out.push({ id: k ? `${vehicle.id}@${k}` : vehicle.id, kind: vehicle.kind, s, vehicle })
      }
    }
    return out
  }
}
