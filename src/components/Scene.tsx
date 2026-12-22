import { memo } from 'react'
import type { Model } from '../model/model'
import type { Tunnel } from '../model/tunnel'

const ends = {
  eb: { label: 'East-bound (NJ → NY)', portal: '12th St' },
  wb: { label: 'West-bound (NJ ← NY)', portal: '14th St' },
}

/** Everything that doesn't move: lanes, markings, pens, labels. Re-renders only when the layout changes. */
export const Scene = memo(function Scene({ model }: { model: Model }) {
  const { x0, L, y, laneH, font, size } = model.lay
  const yMid = (y.wb + 2 * laneH + y.eb) / 2
  return (
    <g className="scene">
      <TunnelScene T={model.wb} />
      <TunnelScene T={model.eb} />
      {size !== 'sm' && <text className="nj-ny" x={x0 + L / 2} y={yMid}>NJ | NY</text>}
      <text className="place" x={x0 + L + 6} y={yMid} dominantBaseline="central" fontSize={font.label}>NYC</text>
    </g>
  )
})

function TunnelScene({ T }: { T: Tunnel }) {
  const { dir, lay, L, lv, rv, facing } = T
  const { x0, laneH, font } = lay
  const y0 = lay.y[dir]
  const yMid = y0 + laneH
  const rLane = T.laneRect(rv)
  const lLane = T.laneRect(lv)
  const pen = T.penRect()
  const right = facing === 'right'
  const hill = (u: number, word: string, arrow: string) => {
    const { x, y } = T.toScreen(u, rv)
    return <text className="hill" x={x} y={y} fontSize={font.lane}>{right ? `${word} ${arrow}` : `${arrow} ${word}`}</text>
  }
  const laneLabel = (v: number, label: string) => {
    const { x, y } = T.toScreen(8, v)
    return <text className="lane-label" x={x} y={y} fontSize={font.lane} textAnchor={right ? 'start' : 'end'}>{label}</text>
  }
  // NJ portal names sit on the direction label's row, clear of the queueing/staging space beside the lanes.
  const portal = <text className="place" x={x0 - 6} y={y0 - 10} textAnchor="end" fontSize={font.label}>{ends[dir].portal}</text>
  return (
    <g className={`tunnel ${dir}`}>
      <text className="dir-label" x={x0} y={y0 - 10} fontSize={font.label + 2}>{ends[dir].label}</text>
      <rect className="lane" x={lLane.x} y={lLane.y} width={lLane.w} height={lLane.h} />
      <rect className="lane" x={rLane.x} y={rLane.y} width={rLane.w} height={rLane.h} />
      <line className="yellow" x1={x0} x2={x0 + L} y1={yMid - 1.5} y2={yMid - 1.5} />
      <line className="yellow" x1={x0} x2={x0 + L} y1={yMid + 1.5} y2={yMid + 1.5} />
      <line className="midpoint" x1={x0 + L / 2} x2={x0 + L / 2} y1={y0} y2={y0 + 2 * laneH} />
      {hill(L / 4, 'downhill', right ? '↘' : '↙')}
      {hill(3 * L / 4, 'uphill', right ? '↗' : '↖')}
      {laneLabel(lv, 'L Lane')}
      {laneLabel(rv, 'R Lane')}
      <rect className="pen" x={pen.x} y={pen.y} width={pen.w} height={pen.h} rx={6} />
      {dir === 'eb' && <text className="pen-label" x={pen.x + pen.w / 2} y={pen.y + pen.h + font.lane + 3} fontSize={font.lane}>Bike Pen</text>}
      {portal}
    </g>
  )
}
