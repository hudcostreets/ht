import { type Config, DEFAULT_CONFIG, type Dir } from './config'
import { type Layout } from './layout'
import { official } from './officials'
import { type Role, roles, Tunnel } from './tunnel'
import type { Vehicle, VState } from './types'

export type Live = { id: string, kind: Vehicle['kind'], s: VState, vehicle: Vehicle }

/** Both directions, plus the officials they share. Pure function of (config, layout). */
export class Model {
  readonly cfg: Config
  readonly lay: Layout
  readonly eb: Tunnel
  readonly wb: Tunnel
  readonly officials: Partial<Record<Role, Vehicle>>
  readonly vehicles: Vehicle[]

  constructor(lay: Layout, cfg: Config = DEFAULT_CONFIG) {
    this.cfg = cfg
    this.lay = lay
    this.eb = new Tunnel('eb', cfg, lay)
    this.wb = new Tunnel('wb', cfg, lay)
    const officials = roles(cfg).map(role => official(role, this.eb, this.wb))
    this.officials = Object.fromEntries(officials.map(o => [o.kind, o]))
    this.vehicles = [...this.wb.vehicles, ...this.eb.vehicles, ...officials]
  }

  official(role: Role): Vehicle {
    const o = this.officials[role]
    if (!o) throw new Error(`No ${role} in this config`)
    return o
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
