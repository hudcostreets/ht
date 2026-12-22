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
