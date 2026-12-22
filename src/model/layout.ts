/**
 * Pixel layout of the viz, as a pure function of the drawing's width. The model is built in these units (so queue
 * spacing, pen grids, etc. look right at every size), and rebuilt when the width changes.
 */
import type { Dir } from './config'

export type PenLayout = { rows: number, cols: number }

export type Layout = {
  /** Drawing width (SVG user units = CSS px). */
  width: number
  size: 'sm' | 'md' | 'lg'
  /** Left margin (tunnel entrance x for E/b). */
  x0: number
  /** Tunnel length. */
  L: number
  /** Approach / exit zones beyond each portal (vehicles fade in/out across them). */
  approach: number
  laneH: number
  /** Top of each direction's two-lane block. */
  y: Record<Dir, number>
  /** Vehicle glyph size (font px). */
  glyph: number
  /** Spacing of vehicles queued in a lane (officials at the entrance; cars following the pace car). */
  queueGap: number
  /** Where officials wait while the other direction has its bike pulse: this far upstream of the entrance… */
  stagingU: number
  /** …and this far outside the R lane, per position (sweep 1, pace 2). */
  stagingV: number
  pen: Record<Dir, PenLayout> & {
    /** Gap between the R lane and the pen. */
    gap: number
    margin: number
    /** Slot pitch along / across the lane. */
    du: number
    dv: number
    cell: number
  }
  /** Font sizes. */
  font: { label: number, sub: number, lane: number }
}

export function layout(width: number): Layout {
  const size = width < 560 ? 'sm' : width < 800 ? 'md' : 'lg'
  const x0 = { sm: 52, md: 70, lg: 100 }[size]
  const approach = { sm: 46, md: 60, lg: 100 }[size]
  const laneH = 30
  return {
    width,
    size,
    x0,
    L: width - x0 - approach,
    approach,
    laneH,
    y: { wb: 100, eb: 200 },
    glyph: size === 'sm' ? 16 : 20,
    queueGap: size === 'sm' ? 20 : 30,
    stagingU: { sm: 18, md: 25, lg: 35 }[size],
    stagingV: size === 'sm' ? 22 : 30,
    pen: {
      eb: { rows: 4, cols: 4 },
      wb: { rows: 2, cols: 8 },
      gap: 10,
      margin: size === 'sm' ? 6 : 10,
      du: size === 'sm' ? 17 : 20,
      dv: size === 'sm' ? 14 : 15,
      cell: size === 'sm' ? 16 : 20,
    },
    font: size === 'sm'
      ? { label: 11, sub: 10, lane: 10 }
      : { label: 14, sub: 13, lane: 12 },
  }
}

/** Pen size (along, across the lane). */
export function penSize({ pen }: Layout, dir: Dir): { w: number, h: number } {
  const { rows, cols } = pen[dir]
  return {
    w: (cols - 1) * pen.du + pen.cell + 2 * pen.margin,
    h: (rows - 1) * pen.dv + pen.cell + 2 * pen.margin,
  }
}
