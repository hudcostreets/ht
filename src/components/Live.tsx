import { clock } from '../clock'
import { useClock } from '../lib/kine/react'
import { clockLabel } from '../model/config'
import type { Model } from '../model/model'
import type { Kind } from '../model/types'
import { useTip } from '../hooks/useTip'

const t = (s: { t: number }) => s.t

const glyph: Record<Kind, string> = { car: '🚗', bike: '🚴', sweep: '🚐', pace: '🚓' }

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
    <g className="vehicles" fontSize={size}>
      {model.live(now).map(({ id, kind, s: { x, y, o, facing }, vehicle }) => (
        <text
          key={id}
          className={`vehicle ${kind}`}
          x={x}
          y={y}
          opacity={o}
          // The emoji all face left (Apple's set); mirror the ones heading right.
          transform={facing === 'right' ? `translate(${2 * x},0) scale(-1,1)` : undefined}
          pointerEvents={o > .3 ? undefined : 'none'}
          {...tip(vehicle.info)}
        >
          {glyph[kind]}
        </text>
      ))}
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
