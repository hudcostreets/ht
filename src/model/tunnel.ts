/**
 * One direction of the tunnel: two lanes, a bike pen, and the cars and bikes that use them.
 *
 * Everything here is written once, in the tunnel's local frame (`u` along the direction of travel, 0 at the
 * entrance; `v` across it, positive to the right of the median), and in tunnel-relative time (0 = pen opens). The
 * frame and `offset` place it on screen and on the clock: W/b is E/b rotated 180°.
 */
import { ahead, fifo, follow, Frame, Motion, Path, PL, slot, type Grid, type XY } from '../lib/kine'
import { type Config, type Dir, dirLabel, minLabel, mod } from './config'
import { type Layout, penSize } from './layout'
import { type Facing, type Vehicle, type Vertex, vert, vstate } from './types'

const { abs, hypot, min, max, round } = Math

export type Role = 'sweep' | 'pace'
export const ROLES: Role[] = ['sweep', 'pace']
/** Position in line at the lane entrance (sweep in front). */
export const roleOrder: Record<Role, number> = { sweep: 1, pace: 2 }

export type Zone = { color: 'green' | 'red', x: number, w: number }

/** Region of the R lane's (τ, u) plane between two PLs, over `[t0, t1]`. */
export type Region = { upper: PL, lower: PL, t0: number, t1: number, area: number }

function region(upper: PL, lower: PL, t0: number, t1: number): Region {
  return { upper, lower, t0, t1, area: upper.integral(t0, t1) - lower.integral(t0, t1) }
}

/** `[u, v, opacity, phase, name?]` */
type Pt = [number, number, number, string, string?]

export class Tunnel {
  readonly dir: Dir
  readonly cfg: Config
  readonly lay: Layout
  /** Clock minute of tunnel-relative 0. */
  readonly offset: number
  readonly frame: Frame
  /** Screen direction of travel. */
  readonly facing: Facing
  readonly L: number
  /** Lane centerlines (local v). */
  readonly lv: number
  readonly rv: number
  readonly penGrid: Grid
  /** Each official's position along the R lane (local u) vs. tunnel-relative time, around its run through here. */
  readonly officialU: Record<Role, PL>
  readonly vehicles: Vehicle[]

  constructor(dir: Dir, cfg: Config, lay: Layout) {
    this.dir = dir
    this.cfg = cfg
    this.lay = lay
    this.offset = cfg.offsets[dir]
    const { x0, L, laneH, pen } = lay
    const yMid = lay.y[dir] + laneH
    this.frame = dir === 'eb' ? Frame.east({ x: x0, y: yMid }) : Frame.west({ x: x0 + L, y: yMid })
    this.facing = dir === 'eb' ? 'right' : 'left'
    this.L = L
    this.lv = -laneH / 2
    this.rv = laneH / 2
    // Bikes are drawn `1 / abreast` as long, so each row of the pen packs `abreast`× as many. (Not more rows too: the
    // snake would get too long to walk in a pen window.)
    const k = cfg.abreast
    this.penGrid = {
      origin: { x: pen.margin + pen.cell / (2 * k), y: laneH + pen.gap + pen.margin + pen.cell / 2 },
      rows: pen[dir].rows,
      cols: pen[dir].cols * k,
      col: { x: pen.du / k, y: 0 },
      row: { x: 0, y: pen.dv },
      order: cfg.penQueue === 'snake' ? 'snake' : 'rows',
    }
    this.officialU = {
      sweep: this.officialRun('sweep'),
      pace: this.officialRun('pace'),
    }
    this.vehicles = [...this.cars(), ...this.bikes()]
  }

  /** Speed in px/min. */
  px(mph: number): number {
    return mph / 60 * this.L / this.cfg.lengthMi
  }

  /** Tunnel-relative time for clock time `t`, in `[0, period)`. */
  rel(t: number): number {
    return mod(t - this.offset, this.cfg.period)
  }

  toScreen(u: number, v: number): XY {
    return this.frame.toScreen(u, v)
  }

  /** Lane rect (screen), for lane `v` center. */
  laneRect(v: number): { x: number, y: number, w: number, h: number } {
    const { L, lay: { laneH } } = this
    return rect(this.toScreen(0, v - laneH / 2), this.toScreen(L, v + laneH / 2))
  }

  penRect(): { x: number, y: number, w: number, h: number } {
    const { w, h } = penSize(this.lay, this.dir)
    const v0 = this.lay.laneH + this.lay.pen.gap
    return rect(this.toScreen(0, v0), this.toScreen(w, v0 + h))
  }

  /** The R lane's bike (green) and buffer (red) spans at clock time `t`, in screen x. */
  zonesAt(t: number): Zone[] {
    const z = this.zonesRel(this.rel(t))
    if (!z) return []
    const out: Zone[] = []
    for (const color of ['green', 'red'] as const) {
      const span = z[color]
      if (!span) continue
      const [a, b] = span.map(u => this.toScreen(u, this.rv).x)
      out.push({ color, x: min(a, b), w: Math.abs(b - a) })
    }
    return out
  }

  /**
   * Bike space ("green"): behind the last car (a front moving at car speed from the entrance when the pen opens),
   * ahead of the sweep. Buffer ("red"): between the pace car and the sweep. In local u, for tunnel-relative `τ`.
   */
  zonesRel(τ: number): { green?: [number, number], red?: [number, number] } | null {
    const { L, cfg, officialU } = this
    const pace = officialU.pace.at(τ)
    if (τ < 0 || pace >= L) return null
    const head = min(L, this.px(cfg.mph.car) * τ)
    const sweep = clamp(officialU.sweep.at(τ), 0, L)
    const back = clamp(pace, 0, L)
    return {
      ...(sweep < head ? { green: [sweep, head] } : {}),
      ...(back < sweep ? { red: [back, sweep] } : {}),
    }
  }

  /**
   * The R lane's bike (green) and buffer (red) regions in (τ, u) space: green is between the sweep and the car-speed
   * front that leaves the entrance when the pen opens; red is between the pace car and the sweep.
   */
  regions(): { green: Region, red: Region } {
    const { L, cfg, officialU: { sweep, pace } } = this
    const sweepOut = sweep.reach(L)
    const paceOut = pace.reach(L)
    if (sweepOut === undefined || paceOut === undefined) throw new Error('officials never exit')
    const head = PL.line(0, 0, this.px(cfg.mph.car)).clamp(0, L, 0, paceOut)
    const S = sweep.clamp(0, L, 0, paceOut)
    const P = PL.min([pace.clamp(0, L, 0, paceOut), S], 0, paceOut)
    return {
      green: region(head, S, 0, sweepOut),
      red: region(S, P, 0, paceOut),
    }
  }

  /**
   * A path through `pts` (local frame). Glyphs face the direction of travel; with `turn`, they face the way they're
   * moving on screen instead (e.g. walking back through the pen to its gate), keeping their last facing on vertical
   * moves.
   */
  private path(pts: Pt[], { turn = false } = {}): Path<Vertex> {
    const { frame } = this
    const verts = pts.map(([u, v, o, phase, name]) => vert(frame, this.facing, u, v, o, phase, name))
    if (turn) {
      let facing = this.facing
      verts.forEach((p, i) => {
        const dx = (verts[i + 1]?.x ?? p.x) - p.x
        if (abs(dx) > 1e-6) facing = dx > 0 ? 'right' : 'left'
        p.facing = facing
      })
    }
    return new Path(verts)
  }

  /** Compile a vehicle moving along `path` with arc length `motion(τ)`, placed on the clock. */
  private vehicle(id: string, kind: Vehicle['kind'], path: Path<Vertex>, motion: PL, info: string, scale = 1): Vehicle {
    const start = max(motion.start, motion.reach(0) ?? motion.start)
    const end = motion.reach(path.length)
    if (end === undefined) throw new Error(`${id} never finishes its path`)
    const track = path.compile(motion, start, end, vstate)
    return { id, kind, dir: this.dir, track: track.shift(this.offset), info, scale }
  }

  /** An official's run through this tunnel: queued at the R-lane entrance from τ=0, then through at its speed. */
  private officialRun(role: Role): PL {
    const { cfg, lay, L } = this
    const v = this.px(cfg.mph[role])
    const start = role === 'sweep' ? cfg.sweepStart : cfg.paceStart
    return new Motion(0, -roleOrder[role] * lay.queueGap).arriveBy(0, start, v).go(L, v).done({ after: v })
  }

  private cars(): Vehicle[] {
    const { cfg, lay, L, lv, rv, dir } = this
    const { period, carsPerMin, paceStart } = cfg
    const A = lay.approach
    const v = this.px(cfg.mph.car)
    const n = round(period * carsPerMin)
    const lane = (lv: number) => this.path([
      [-A, lv, 0, 'approach'],
      [0, lv, 1, 'tunnel', 'entrance'],
      [L, lv, 1, 'exit'],
      [L + A, lv, 0, 'exit'],
    ])
    const lPath = lane(lv), rPath = lane(rv)
    // R-lane arrivals while it's closed drift into the L lane on the approach, entering between two L-lane cars.
    const merge = this.path([
      [-A, rv, 0, 'approach'],
      [-A * .6, lv, .4, 'approach'],
      [0, lv, 1, 'tunnel', 'entrance'],
      [L, lv, 1, 'exit'],
      [L + A, lv, 0, 'exit'],
    ])
    const label = (lane: string, a: number) => `Car, ${dirLabel[dir]} ${lane} lane, enters ${minLabel(a + this.offset)}`
    const out: Vehicle[] = []
    for (let k = 0; k < n; k++) {
      const e = (k + .5) / carsPerMin
      const m = new Motion(e - lPath.s('entrance') / v).go(lPath.length, v).done()
      out.push(this.vehicle(`car-${dir}-L-${k}`, 'car', lPath, m, label('L', e)))
    }
    // Cars returning to the R lane follow the pace car, then each other (slowing and bunching behind it).
    let leader: PL = this.officialU.pace
    for (let k = 0; k < n; k++) {
      const a = k / carsPerMin
      if (a < paceStart) {
        const m = new Motion(a - merge.s('entrance') / v).go(merge.length, v).done()
        out.push(this.vehicle(`car-${dir}-R-${k}`, 'car', merge, m, `${label('R', a)} (merges into L lane)`))
      } else {
        const free = PL.line(a, 0, v)
        const u = follow(leader, { free, speed: v, gap: lay.queueGap, t0: a - 2 * A / v, t1: a + 2 * (L + A) / v + period / 2 })
        leader = u
        const behind = u.at(a) < -1e-6 ? ' (behind the pace car)' : ''
        out.push(this.vehicle(`car-${dir}-R-${k}`, 'car', rPath, u.shift(0, A), `${label('R', a)}${behind}`))
      }
    }
    return out
  }

  private bikes(): Vehicle[] {
    const { cfg, lay, L, rv, dir, penGrid } = this
    const { period, bikesPerMin, bikesReleasedPerMin, penOpenMins, mph, abreast, penQueue } = cfg
    const { laneH, pen } = lay
    const A = lay.approach
    const n = round(period * bikesPerMin)
    // When each bike reaches the pen (the back of the line, or its slot).
    const arrivals = [...Array(n).keys()].map(j => j / bikesPerMin)
    // Riders leaving together go as a batch, a batch per `headway` (the same rate in bikes/min either way).
    const headway = abreast / bikesReleasedPerMin
    const [flat, down, up] = [mph.bikeFlat, mph.bikeDown, mph.bikeUp].map(m => this.px(m))
    // Pen slot pitch.
    const du = penGrid.col.x, dv = penGrid.row.y
    const rideIn = 2 * du
    // Moves in and out of the pen are scaled to the pen (not the tunnel), so they stay brisk on small screens, and
    // quick enough for a batch to file out (and the line to step up) between releases.
    const walk = max(flat, 8 * pen.du, 1.25 * abreast * max(du, dv) / headway)
    // The pen's gate: its upstream, lane-side corner; from there, into the lane at the portal.
    const gate: Pt = [-pen.margin, rv + laneH / 2 + pen.gap / 2, 1, 'leaving pen', 'gate']
    const snake = penQueue === 'snake' ? this.snake(gate, walk, rideIn) : undefined
    // Released through the gate no sooner than they could walk there: the length of the snake (if it's empty), or from
    // the farthest slot.
    const places = penGrid.rows * penGrid.cols
    const farthest = max(...[...Array(places).keys()].map(i => {
      const { x, y } = slot(penGrid, i)
      return hypot(x - gate[0], y - gate[1])
    }))
    const { departs, slots } = fifo({
      arrivals: arrivals.map(a => a + (snake ? snake.walkIn : farthest / walk)),
      headway,
      period,
      batch: abreast,
      window: { open: 0, close: penOpenMins },
    })
    // A batch files out through the gate one pitch apart.
    const dep = (i: number) => departs[mod(i, n)] + Math.floor(i / n) * period
    const rank = departs.map((d, j) => {
      let r = 0
      while (r + 1 < abreast && abs(dep(j - r - 1) - d) < 1e-9) r++
      return r
    })
    const gateT = departs.map((d, j) => d + rank[j] * du / walk)
    const leaves = snake && gateT.map(g => g - snake.toGate)
    return arrivals.map((a, j) => {
      // In the lane: side by side in batches, or staggered across the lane (so the cohort reads as a group of riders).
      const bv = abreast > 1
        ? rv + (rank[j] - (abreast - 1) / 2) * laneH / abreast
        : rv + ((j % 3) - 1) * laneH * .22
      const lane: Pt[] = [
        [0, bv, 1, 'downhill', 'entrance'],
        [L / 2, bv, 1, 'uphill', 'mid'],
        [L, bv, 1, 'exit', 'exit'],
        [L + A, bv, 0, 'exit'],
      ]
      let path: Path<Vertex>
      let m: Motion
      if (!snake && departs[j] - a < 1e-9) {
        // Arrived to an open, empty pen: straight in.
        path = this.path([[-A, bv, 0, 'approach'], ...lane])
        m = new Motion(a - A / flat).go(path.s('entrance'), flat)
      } else if (snake && leaves) {
        // Join the snake at its tail end, walk up to the back of the line, and step up as those ahead leave.
        path = this.path([...snake.pts, gate, ...lane], { turn: true })
        m = new Motion(a - rideIn / walk).go(path.s(snake.tail), walk)
        for (const [t, k] of ahead(arrivals, leaves, period, j)) {
          if (k >= snake.places) throw new Error(`${dir} pen overflows: ${k + 1} in line, ${snake.places} places`)
          m.hold(t).go(path.s(`q${k}`), walk)
        }
        m.arriveBy(path.s('gate'), gateT[j], walk)
      } else {
        // Wait in the next free slot, then leave from there.
        const { x: u, y: v } = slot(penGrid, slots[j])
        path = this.path([[u - rideIn, v, 0, 'arriving'], [u, v, 1, 'pen', 'slot'], gate, ...lane], { turn: true })
        m = new Motion(a - rideIn / walk).go(path.s('slot'), walk).arriveBy(path.s('gate'), gateT[j], walk)
      }
      m.go(path.s('entrance'), walk).go(path.s('mid'), down).go(path.s('exit'), up).go(path.length, flat)
      const motion = m.done()
      const enters = motion.reach(path.s('entrance'))!
      const info = `Bike #${j + 1}, ${dirLabel[dir]}: arrives ${minLabel(a + this.offset)}, enters ${minLabel(enters + this.offset)}`
      return this.vehicle(`bike-${dir}-${j}`, 'bike', path, motion, info, 1 / abreast)
    })
  }

  /**
   * The pen as one serpentine line: places `q0` (the head, by the gate) … `q{N-1}`, entered past the tail end. `walkIn`
   * is the unobstructed walk from the tail to the gate, `toGate` from the head.
   */
  private snake(gate: Pt, walk: number, rideIn: number) {
    const { penGrid } = this
    const places = penGrid.rows * penGrid.cols
    const q = (k: number) => slot(penGrid, k)
    const last = q(places - 1), prev = q(places - 2)
    const out = rideIn / hypot(last.x - prev.x, last.y - prev.y)
    const entry: Pt = [last.x + (last.x - prev.x) * out, last.y + (last.y - prev.y) * out, 0, 'arriving']
    const line: Pt[] = [...Array(places).keys()].reverse().map(k => [q(k).x, q(k).y, 1, 'pen', `q${k}`])
    let len = 0
    for (let k = places - 1; k > 0; k--) len += hypot(q(k).x - q(k - 1).x, q(k).y - q(k - 1).y)
    const toGate = hypot(q(0).x - gate[0], q(0).y - gate[1]) / walk
    return { pts: [entry, ...line], places, tail: `q${places - 1}`, toGate, walkIn: len / walk + toGate }
  }
}

function clamp(x: number, lo: number, hi: number) {
  return min(hi, max(lo, x))
}

function rect(a: XY, b: XY) {
  return { x: min(a.x, b.x), y: min(a.y, b.y), w: Math.abs(b.x - a.x), h: Math.abs(b.y - a.y) }
}
