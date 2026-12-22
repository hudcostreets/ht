import { memo } from 'react'
import { Icon } from './Icons'

const rows: { swatch: 'green' | 'red' | 'car' | 'sweep' | 'pace', label: string }[] = [
  { swatch: 'green', label: 'Bike space' },
  { swatch: 'red', label: 'Buffer' },
  { swatch: 'car', label: 'Car space' },
  { swatch: 'sweep', label: '"Sweep" clears stragglers' },
  { swatch: 'pace', label: '"Pace car" reopens lane to cars' },
]

export const LEGEND_ROW = 16

/** Legend, top-left at (x, y); `LEGEND_ROW` px per row below a title row. */
export const Legend = memo(function Legend({ x, y, fontSize }: { x: number, y: number, fontSize: number }) {
  return (
    <g className="legend" transform={`translate(${x},${y})`} fontSize={fontSize}>
      <text className="title" x={0} y={0}>Legend</text>
      {rows.map(({ swatch, label }, i) => {
        const cy = (i + 1) * LEGEND_ROW
        return (
          <g key={label} transform={`translate(0,${cy})`}>
            {swatch === 'green' || swatch === 'red' || swatch === 'car'
              ? <rect className={swatch === 'car' ? 'lane' : `zone ${swatch}`} x={0} y={-9} width={20} height={10} />
              : <Icon kind={swatch} x={10} y={-4} size={fontSize + 3} />}
            <text x={25} y={0}>{label}</text>
          </g>
        )
      })}
    </g>
  )
})
