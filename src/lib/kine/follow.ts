/**
 * Car-following (Newell's simplified model, space-gap form), exact on piecewise-linear trajectories.
 *
 * A follower moving at free speed `v` along the same 1D coordinate as its leader stays at least `gap` behind the
 * leader's trajectory: `u(t) = min(free(t), inf_{τ≤t} [leader(τ) − gap + v·(t − τ)])`. It slows to match a slower
 * leader, queues behind a stopped one, and resumes free speed (never teleporting) once the leader pulls away.
 */
import { PL } from './pl'

export type FollowOptions = {
  /** Follower's free-flow trajectory (e.g. `PL.line(arrive, 0, v)`); must have constant slope `speed`. */
  free: PL
  /** Free speed (slope of `free`). */
  speed: number
  /** Minimum distance behind the leader. */
  gap: number
  /** Compute over `[t0, t1]`. */
  t0: number
  t1: number
}

export function follow(leader: PL | undefined, { free, speed, gap, t0, t1 }: FollowOptions): PL {
  if (!leader) return free.clip(t0, t1)
  // M(t) = min_{τ ≤ t} (leader(τ) − v·τ); constraint(t) = M(t) + v·t − gap
  const start = Math.min(t0, leader.start)
  const constraint = leader.addLine(0, -speed).runningMin(start, t1).addLine(-gap, speed)
  return PL.min([free, constraint], t0, t1)
}

export type ProfileOptions = {
  /**
   * Free-flow travel time as a (strictly increasing) function of position: `time.at(u)` is when an unobstructed
   * follower that's at 0 at time 0 reaches `u`. E.g. a bike that's fast downhill and slow uphill.
   */
  time: PL
  /** Minimum distance behind the leader. */
  gap: number
  /** Compute over `[t0, t1]`. */
  t0: number
  t1: number
}

/**
 * The farthest a follower can be at each time, behind `leader`, when its free speed depends on where it is. In units
 * of free-flow time (`w = time(u)`) it always moves at speed 1, so Newell's construction applies there, exactly:
 * `time(bound(t)) = inf_{τ≤t} [time(leader(τ) − gap) + t − τ]`.
 */
export function followBound(leader: PL, { time, gap, t0, t1 }: ProfileOptions): PL {
  const start = Math.min(t0, leader.start)
  const w = time.of(leader.addLine(-gap, 0), start, t1)
  const bound = w.addLine(0, -1).runningMin(start, t1).addLine(0, 1).clip(t0, t1)
  return time.inverse().of(bound, t0, t1)
}

/** Newell car-following with a position-dependent free speed (see `followBound`); `free` is the follower alone. */
export function followProfile(leader: PL | undefined, { free, ...opts }: ProfileOptions & { free: PL }): PL {
  if (!leader) return free.clip(opts.t0, opts.t1)
  return PL.min([free, followBound(leader, opts)], opts.t0, opts.t1)
}
