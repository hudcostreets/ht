/**
 * Grid slots, e.g. for a waiting area that fills front-to-back. Slot 0 is at `origin`; slots fill along `col` first
 * (`cols` per row), then step along `row`.
 */
import type { XY } from './frame'

export type Grid = {
  origin: XY
  rows: number
  cols: number
  /** Offset between adjacent columns / rows. */
  col: XY
  row: XY
}

export function slot({ origin, rows, cols, col, row }: Grid, i: number): XY {
  if (i < 0 || i >= rows * cols) throw new Error(`Grid slot ${i} out of range (${rows}×${cols})`)
  const r = Math.floor(i / cols), c = i % cols
  return { x: origin.x + c * col.x + r * row.x, y: origin.y + c * col.y + r * row.y }
}
