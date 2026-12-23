import type { Frame, Track, XY } from '../lib/kine'
import type { Dir } from './config'

export type Kind = 'car' | 'bike' | 'lead' | 'sweep' | 'pace'

export type Facing = 'right' | 'left'

/** Screen-space state of a vehicle at an instant. */
export type VState = {
  x: number
  y: number
  /** Opacity. */
  o: number
  phase: string
  /** Which way the glyph faces on screen. */
  facing: Facing
}

export type Vertex = VState & { name?: string }

export type Vehicle = {
  id: string
  kind: Kind
  dir?: Dir
  track: Track<VState>
  /** Tooltip text. */
  info: string
  /** Glyph size, relative to a car's. */
  scale: number
}

/** Drop path-only fields. */
export const vstate = ({ x, y, o, phase, facing }: Vertex): VState => ({ x, y, o, phase, facing })

/** A vertex in a tunnel's local frame (`u` along travel from the entrance, `v` to the right of the median). */
export function vert(frame: Frame, facing: Facing, u: number, v: number, o: number, phase: string, name?: string): Vertex {
  const { x, y }: XY = frame.toScreen(u, v)
  return { x, y, o, phase, facing, ...(name ? { name } : {}) }
}
