/**
 * The officials (lead car, sweep van, pace car): each makes one loop per hour through both tunnels.
 *
 * Each waits beside a tunnel's entrance while the other direction has its bike pulse, pulls into its place in the R
 * lane (the lead car up to the entrance, behind the last car; the others as the pen opens, sweep in front), runs
 * through (as `Tunnel.run` has it: at its speed, or the speed of whatever's ahead of it), and on exiting turns around
 * through the margin beside the portals to wait at the other tunnel.
 */
import { Motion, Path } from '../lib/kine'
import { carMph, mins } from './config'
import { laneOrder, type Role, roles, type Tunnel } from './tunnel'
import { type Vehicle, vert, vstate } from './types'

const info: Record<Role, (mph: number) => string> = {
  lead: mph => `Lead car (${mph} mph): enters behind the last car as the pen opens; bikes follow it, so however slow traffic is, they never catch up to it`,
  sweep: mph => `Sweep van (${mph} mph): follows the last bikes through, picking up stragglers`,
  pace: mph => `Pace car (${mph} mph): leads cars back into the lane, behind the sweep`,
}

export function official(role: Role, eb: Tunnel, wb: Tunnel): Vehicle {
  const { cfg, lay } = eb
  const k = laneOrder[role], side = roles(cfg).indexOf(role) + 1
  const stops = (T: Tunnel) => {
    const { frame, facing: heading, L, rv, dir } = T
    return [
      vert(frame, heading, -lay.stagingU, rv + lay.stagingV * side, 1, 'waiting', `side-${dir}`),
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
  const t0 = eb.offset + eb.pullIn(role)
  const m = new Motion(t0)
  // Pull into the lane, then through it to the margin, as the tunnel's run has it (`tw`: when its pen opens).
  const through = (T: Tunnel, tw: number) => {
    const lane = s(`lane-${T.dir}`)
    m.go(lane, v)
    const run = T.run(role)
    const queued = m.t - tw
    if (Math.abs(run.at(queued) + k * lay.queueGap) > 1e-6) {
      throw new Error(`${role} reaches its place in the ${T.dir} lane at ${queued}, after its run there has started`)
    }
    const out = run.reach(T.L + lay.stagingU)
    if (out === undefined) throw new Error(`${role} never leaves the ${T.dir} tunnel`)
    m.then(run.breaks(queued, out).slice(1).map(τ => ({ t: τ + tw, v: lane + k * lay.queueGap + run.at(τ) })))
  }
  through(eb, eb.offset)
  m.go(s('side-wb'), v)
  const tw = wb.offset + period * Math.ceil((m.t - wb.offset - wb.pullIn(role)) / period)
  m.hold(tw + wb.pullIn(role))
  through(wb, tw)
  m.go(path.length, v)
  if (m.t > t0 + period) {
    throw new Error(`${role} can't complete its loop in ${period} mins (needs ${(m.t - t0).toFixed(1)})`)
  }
  m.hold(t0 + period)
  const track = path.compile(m.done(), t0, t0 + period, vstate)
  const mph = cfg.mph[role]
  const desc = role === 'lead' && cfg.traffic === 'jam'
    ? `${info[role](mph)}. Traffic is moving at ${carMph(cfg)} mph.`
    : `${info[role](mph)}. ${mins(cfg.lengthMi, mph).toFixed(0)} mins through the tunnel.`
  return { id: role, kind: role, track, info: desc, scale: 1 }
}
