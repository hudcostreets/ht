/**
 * The sweep van and pace car: one loop per hour through both tunnels.
 *
 * Each waits beside a tunnel's entrance while the other direction has its bike pulse, pulls into the R lane's
 * entrance when this tunnel's pen opens (sweep in front), sets off at its start time, and on exiting turns around
 * through the margin beside the portals to wait at the other tunnel.
 */
import { Motion, Path } from '../lib/kine'
import { mins } from './config'
import { type Role, roleOrder, type Tunnel } from './tunnel'
import { type Vehicle, vert, vstate } from './types'

const info: Record<Role, (mph: number) => string> = {
  sweep: mph => `Sweep van (${mph} mph): follows the last bikes through, picking up stragglers`,
  pace: mph => `Pace car (${mph} mph): leads cars back into the lane, behind the sweep`,
}

export function official(role: Role, eb: Tunnel, wb: Tunnel): Vehicle {
  const { cfg, lay } = eb
  const k = roleOrder[role]
  const start = role === 'sweep' ? cfg.sweepStart : cfg.paceStart
  const stops = (T: Tunnel) => {
    const { frame, facing: heading, L, rv, dir } = T
    return [
      vert(frame, heading, -lay.stagingU, rv + lay.stagingV * k, 1, 'waiting', `side-${dir}`),
      vert(frame, heading, -k * lay.queueGap, rv, 1, 'queued', `lane-${dir}`),
      vert(frame, heading, 0, rv, 1, 'tunnel', `entrance-${dir}`),
      vert(frame, heading, L, rv, 1, 'turning around', `exit-${dir}`),
      // Same screen x as the other tunnel's waiting spot, so the turnaround is a straight line between them.
      vert(frame, heading, L + lay.stagingU, rv, 1, 'turning around', `margin-${dir}`),
    ]
  }
  const [E, W] = [stops(eb), stops(wb)]
  const path = new Path([...E, ...W, { ...E[0], name: 'end' }])
  const s = (name: string) => path.s(name)

  const { period } = cfg
  const v = eb.px(cfg.mph[role])
  const t0 = eb.offset
  const m = new Motion(t0)
    .go(s('lane-eb'), v)
    .arriveBy(s('entrance-eb'), t0 + start, v)
    .go(s('side-wb'), v)
  const tw = wb.offset + period * Math.ceil((m.t - wb.offset) / period)
  m.hold(tw)
    .go(s('lane-wb'), v)
    .arriveBy(s('entrance-wb'), tw + start, v)
    .go(path.length, v)
  if (m.t > t0 + period) {
    throw new Error(`${role} can't complete its loop in ${period} mins (needs ${(m.t - t0).toFixed(1)})`)
  }
  m.hold(t0 + period)
  const track = path.compile(m.done(), t0, t0 + period, vstate)
  const mph = cfg.mph[role]
  const desc = `${info[role](mph)}. ${mins(cfg.lengthMi, mph).toFixed(0)} mins through the tunnel.`
  return { id: role, kind: role, track, info: desc, scale: 1 }
}
