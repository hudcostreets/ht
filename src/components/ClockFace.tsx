import { memo } from 'react'
import { clock } from '../clock'
import { useClock } from '../lib/kine/react'
import { type Config, DIRS } from '../model/config'

const { cos, sin, PI } = Math

/** Point at `r` from the center, at clock minute `m`. */
const at = (m: number, r: number) => {
  const a = (m / 60) * 2 * PI - PI / 2
  return { x: 40 + r * cos(a), y: 40 + r * sin(a) }
}

function slice(m0: number, m1: number, r: number) {
  const a = at(m0, r), b = at(m1, r)
  const large = m1 - m0 > 30 ? 1 : 0
  return `M 40 40 L ${a.x} ${a.y} A ${r} ${r} 0 ${large} 1 ${b.x} ${b.y} Z`
}

/** Analog clock (80×80 units, scaled to `size`), with each direction's bike pulse (green) and buffer (red) marked. */
export const ClockFace = memo(function ClockFace({ cfg, x, y, size }: { cfg: Config, x: number, y: number, size: number }) {
  return (
    <g className="clock" transform={`translate(${x},${y}) scale(${size / 80})`}>
      <circle className="face" cx={40} cy={40} r={38} />
      {DIRS.map(dir => {
        const o = cfg.offsets[dir]
        return (
          <g key={dir}>
            <path className="zone green" d={slice(o, o + cfg.penOpenMins, 36)} />
            <path className="zone red" d={slice(o + cfg.penOpenMins, o + cfg.sweepStart, 36)} />
          </g>
        )
      })}
      {[...Array(12).keys()].map(i => {
        const main = i % 3 === 0
        const a = at(i * 5, main ? 30 : 32), b = at(i * 5, 35)
        return <line key={i} className="tick" x1={a.x} y1={a.y} x2={b.x} y2={b.y} strokeWidth={main ? 2 : 1} />
      })}
      {[[12, 40, 15], [3, 65, 43], [6, 40, 70], [9, 15, 43]].map(([n, x, y]) => (
        <text key={n} className="num" x={x} y={y}>{n}</text>
      ))}
      <line className="hour-hand" x1={40} y1={40} x2={40} y2={20} />
      <MinuteHand />
      <circle className="hub" cx={40} cy={40} r={3} />
    </g>
  )
})

function MinuteHand() {
  const deg = useClock(clock, s => Math.round(s.t * 60) / 10)  // 0.1° steps
  return <line className="minute-hand" x1={40} y1={40} x2={40} y2={13} transform={`rotate(${deg} 40 40)`} />
}
