import { clock } from '../clock'
import { useClock } from '../lib/kine/react'
import { clockLabel } from '../model/config'
import type { Model } from '../model/model'
import { useTip } from '../hooks/useTip'
import { Icon } from './Icons'

const t = (s: { t: number }) => s.t

/** Green (bike) and red (buffer) spans of each R lane. */
export function Zones({ model }: { model: Model }) {
  const now = useClock(clock, t)
  return (
    <g className="zones">
      {[model.wb, model.eb].map(T => {
        const { y, h } = T.laneRect(T.rv)
        return T.zonesAt(now).map(({ color, x, w }) => (
          <rect key={`${T.dir}-${color}`} className={`zone ${color}`} x={x} y={y} width={w} height={h} />
        ))
      })}
    </g>
  )
}

export function Vehicles({ model }: { model: Model }) {
  const now = useClock(clock, t)
  const tip = useTip()
  const { glyph: size } = model.lay
  return (
    <g className="vehicles">
      {model.live(now).map(({ id, kind, s: { x, y, o, facing, phase }, vehicle }) => {
        const riding = kind === 'bike' && (phase === 'downhill' || phase === 'uphill') && vehicle.dir !== undefined
        const mixed = riding && model.tunnel(vehicle.dir!).inTraffic(now, { x, y })
        const info = mixed ? `${vehicle.info}. Riding in traffic: it's caught up to the cars ahead` : vehicle.info
        return (
          <g key={id}>
            {mixed && <circle className="in-traffic" cx={x} cy={y} r={size * vehicle.scale * .62} />}
            <Icon
              className={`vehicle ${kind}`}
              kind={kind}
              x={x}
              y={y}
              size={size}
              scale={vehicle.scale}
              facing={facing}
              opacity={o}
              pointerEvents={o > .3 ? undefined : 'none'}
              {...tip(info)}
            />
          </g>
        )
      })}
    </g>
  )
}

/** `:mm` readout (tenths when paused between whole minutes). */
export function Readout({ x, y, fontSize }: { x: number, y: number, fontSize: number }) {
  const label = useClock(clock, s => {
    const tenths = Math.round(s.t * 10) / 10
    return !s.playing && !Number.isInteger(tenths) ? clockLabel(tenths, clock.period, 1) : clockLabel(s.t, clock.period)
  })
  return <text className="readout" x={x} y={y} fontSize={fontSize}>{label}</text>
}
