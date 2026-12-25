import { useMemo, useRef } from 'react'
import { useWidth } from '../hooks/useWidth'
import type { Config } from '../model/config'
import { layout } from '../model/layout'
import { Model } from '../model/model'
import { ClockFace } from './ClockFace'
import { Controls, type Options, type Playback } from './Controls'
import { IconDefs } from './Icons'
import { arrange } from './arrange'
import { Legend } from './Legend'
import { Readout, Vehicles, Zones } from './Live'
import { Scene } from './Scene'
import { CSS_VARS, sceneCss } from './sceneCss'

const CSS = sceneCss(CSS_VARS)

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
          <style>{CSS}</style>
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
