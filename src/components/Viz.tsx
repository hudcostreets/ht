import { useMemo, useRef } from 'react'
import { useWidth } from '../hooks/useWidth'
import type { Config } from '../model/config'
import { layout } from '../model/layout'
import { Model } from '../model/model'
import { ClockFace } from './ClockFace'
import { Controls, type Options, type Playback } from './Controls'
import { IconDefs } from './Icons'
import { Legend, LEGEND_ROW } from './Legend'
import { legendRows } from './legendRows'
import { Readout, Vehicles, Zones } from './Live'
import { Scene } from './Scene'

const { max, min } = Math

/** Where the non-tunnel bits go, around the model's geometry. */
function arrange(model: Model) {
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

/**
 * The animated diagram. Sized to its container: the model is rebuilt (in pixels) when the width changes, and only
 * the live layers (zones, vehicles, clock hand, readout) re-render per frame.
 */
export function Viz({ cfg, playback, options, clean }: { cfg: Config, playback: Playback, options: Options, clean?: boolean }) {
  const ref = useRef<HTMLDivElement>(null)
  const width = useWidth(ref)
  const model = useMemo(() => width ? new Model(layout(width), cfg) : undefined, [width, cfg])
  const a = useMemo(() => model && arrange(model), [model])
  return (
    <div ref={ref} className={`viz${a?.tuck ? ' tuck' : ''}`}>
      {model && a && (
        <svg viewBox={`0 ${a.viewBox.y} ${width} ${a.viewBox.h}`} width={width} height={a.viewBox.h}>
          <IconDefs />
          <Scene model={model} />
          <Zones model={model} />
          <Legend {...a.legend} />
          {!clean && <Controls {...a.gear} playback={playback} options={options} />}
          <ClockFace cfg={model.cfg} {...a.clock} />
          <Readout {...a.readout} />
          <Vehicles model={model} />
        </svg>
      )}
    </div>
  )
}
