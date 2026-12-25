import type { Model } from '../model/model'
import { LEGEND_ROW } from './Legend'
import { legendRows } from './legendRows'

const { max, min } = Math

/** Where the non-tunnel bits go, around the model's geometry. */
export function arrange(model: Model) {
  const { lay, eb, wb } = model
  const { x0, L, laneH, font, size } = lay
  const ebPen = eb.penRect()
  const wbPen = wb.penRect()
  const legendX = ebPen.x + ebPen.w + (size === 'sm' ? 12 : 20)
  const legendY = ebPen.y + font.lane + 2
  const legendFont = size === 'sm' ? 11 : 12
  const rows = legendRows(model.cfg)
  const legendBottom = legendY + rows.length * LEGEND_ROW + 4
  const penBottom = ebPen.y + ebPen.h + font.lane + 6
  // Officials wait beside each entrance, outside the R lane, one per row.
  const staged = (T: typeof eb) => T.toScreen(-lay.stagingU, T.rv + lay.stagingV * (T.roles.length + .5)).y
  const bottom = max(legendBottom, penBottom, staged(eb))
  const clockTop = lay.y.eb + 2 * laneH + 10
  const clockSize = min(size === 'sm' ? 64 : 90, bottom - clockTop)
  const top = min(wbPen.y, lay.y.wb - 10 - font.label - 4, staged(wb))
  return {
    viewBox: { y: top - 6, h: bottom + 6 - (top - 6) },
    legend: { x: legendX, y: legendY, fontSize: legendFont, rows },
    gear: { x: legendX + (size === 'sm' ? 62 : 70), y: legendY - 4, size: size === 'sm' ? 14 : 16 },
    clock: { x: x0 + L - clockSize, y: clockTop, size: clockSize },
    readout: { x: x0 + L - 8, y: (lay.y.wb + 2 * laneH + lay.y.eb) / 2, fontSize: size === 'sm' ? 16 : 22 },
    /** Whether the W/b pen clears the page header, so the viz can tuck up under it. */
    tuck: wbPen.x > 420,
  }
}
