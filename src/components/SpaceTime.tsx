import { memo, useMemo, useRef } from 'react'
import { clock } from '../clock'
import { useWidth } from '../hooks/useWidth'
import type { PL } from '../lib/kine'
import { useClock } from '../lib/kine/react'
import { clockLabel, type Dir, minLabel } from '../model/config'
import type { Model } from '../model/model'
import type { Region, Tunnel } from '../model/tunnel'
import { useTip } from '../hooks/useTip'

const ROW = 40
const GAP = 12
const TOP = 8
const AXIS = 28

type Row = { dir: Dir, lane: 'L' | 'R', label: string }
const rows: Row[] = [
  { dir: 'wb', lane: 'R', label: '← W/b R' },
  { dir: 'wb', lane: 'L', label: '← W/b L' },
  { dir: 'eb', lane: 'L', label: 'E/b L →' },
  { dir: 'eb', lane: 'R', label: 'E/b R →' },
]

const pct = (x: number) => `${(100 * x).toFixed(1)}%`

/**
 * Space-time diagram of all four lanes over the hour: x is clock time, y is position along the tunnel (entrance at
 * the bottom of each row, exit at the top). Regions are exact polygons from the model's PLs.
 */
export function SpaceTime({ model }: { model: Model }) {
  const ref = useRef<HTMLDivElement>(null)
  const width = useWidth(ref)
  const { cfg } = model
  const stats = useMemo(() => {
    const total = 4 * cfg.period
    let bike = 0, buffer = 0
    for (const T of [model.eb, model.wb]) {
      const { green, red } = T.regions()
      bike += green.area / T.L
      buffer += red.area / T.L
    }
    return { bike: bike / total, buffer: buffer / total, car: 1 - (bike + buffer) / total }
  }, [model, cfg])
  return (
    <div ref={ref}>
      <h2>Space-Time Diagram</h2>
      <p className="stats">
        Overall allocation:{' '}
        <span className="key"><i className="swatch car" /><strong>{pct(stats.car)}</strong> cars</span>,{' '}
        <span className="key"><i className="swatch green" /><strong>{pct(stats.bike)}</strong> bikes</span>,{' '}
        <span className="key"><i className="swatch red" /><strong>{pct(stats.buffer)}</strong> buffer</span>{' '}
        (between the sweep and pace car).
      </p>
      <p className="how-to-read">
        Each row is one lane over an hour: time runs left to right, and position in the tunnel bottom (entrance) to top
        (exit). Slanted edges are the {cfg.lead ? 'lead car, sweep' : 'sweep'} and pace car moving through; the
        vertical line is now.
      </p>
      {width > 0 && <Diagram model={model} width={width} />}
    </div>
  )
}

const Diagram = memo(function Diagram({ model, width }: { model: Model, width: number }) {
  const tip = useTip()
  const { cfg } = model
  const { period } = cfg
  const margin = width < 500 ? 6 : 40
  const plotW = width - 2 * margin
  const height = TOP + 4 * ROW + 3 * GAP + AXIS
  const X = (t: number) => margin + t / period * plotW
  const rowY = (i: number) => TOP + i * (ROW + GAP)
  const ticks = width < 400 ? [0, 30, 60] : [0, 15, 30, 45, 60]

  const poly = (T: Tunnel, { upper, lower, t0, t1 }: Region, i: number, shift: number) => {
    const y0 = rowY(i) + ROW
    const pts = (f: PL) => f.breaks(t0, t1).map(τ => [X(τ + T.offset + shift), y0 - f.at(τ) / T.L * ROW])
    return [...pts(upper), ...pts(lower).reverse()].map(([x, y]) => `${x},${y}`).join(' ')
  }

  return (
    <svg className="spacetime" viewBox={`0 0 ${width} ${height}`} width={width} height={height}>
      <defs>
        <clipPath id="st-plot"><rect x={margin} y={0} width={plotW} height={height} /></clipPath>
      </defs>
      {rows.map(({ dir, lane, label }, i) => {
        const T = model.tunnel(dir)
        const y = rowY(i)
        const { green, red } = T.regions()
        const carShare = 1 - (green.area + red.area) / T.L / period
        const sweepOut = green.t1
        const bikeTip = `Bike space: bikes entering ${minLabel(T.offset)}–${minLabel(T.offset + cfg.penOpenMins)} have ${Math.round(sweepOut - cfg.penOpenMins)}–${Math.round(sweepOut)} mins to cross, ahead of the sweep`
        const laneTip = lane === 'L'
          ? 'Cars have the L lane 100% of the hour'
          : `Cars have the R lane for ${pct(carShare)} of its space-time`
        return (
          <g key={label}>
            <rect className="st-lane" x={margin} y={y} width={plotW} height={ROW} {...tip(laneTip)} />
            {lane === 'R' && (
              <g clipPath="url(#st-plot)">
                {[0, -period].map(shift => (
                  <g key={shift}>
                    <polygon className="zone green" points={poly(T, green, i, shift)} {...tip(bikeTip)} />
                    <polygon className="zone red" points={poly(T, red, i, shift)} {...tip('Buffer between the "Sweep" and the "Pace car"')} />
                  </g>
                ))}
              </g>
            )}
            <text className="st-label" x={dir === 'wb' ? margin + plotW - 5 : margin + 5} y={y + ROW / 2} textAnchor={dir === 'wb' ? 'end' : 'start'}>
              {label}
            </text>
          </g>
        )
      })}
      {ticks.map(m => (
        <g key={m} className="st-tick">
          <line x1={X(m)} x2={X(m)} y1={rowY(3) + ROW} y2={rowY(3) + ROW + 5} />
          <text x={X(m)} y={rowY(3) + ROW + 17}>{clockLabel(m === period ? 0 : m)}</text>
        </g>
      ))}
      <Now x={X} y0={TOP - 4} y1={rowY(3) + ROW + 4} />
    </svg>
  )
})

function Now({ x, y0, y1 }: { x: (t: number) => number, y0: number, y1: number }) {
  const t = useClock(clock, s => Math.round(s.t * 20) / 20)
  return <line className="st-now" x1={x(t)} x2={x(t)} y1={y0} y2={y1} />
}
