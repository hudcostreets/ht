import { memo } from 'react'
import { Icon } from './Icons'
import type { Row } from './legendRows'

export const LEGEND_ROW = 16

/** Legend, top-left at (x, y); `LEGEND_ROW` px per row below a title row. */
export const Legend = memo(function Legend({ x, y, fontSize, rows }: { x: number, y: number, fontSize: number, rows: Row[] }) {
  return (
    <g className="legend" transform={`translate(${x},${y})`} fontSize={fontSize}>
      <text className="title" x={0} y={0}>Legend</text>
      {rows.map(({ swatch, label }, i) => {
        const cy = (i + 1) * LEGEND_ROW
        return (
          <g key={label} transform={`translate(0,${cy})`}>
            {swatch === 'green' || swatch === 'red' || swatch === 'car'
              ? <rect className={swatch === 'car' ? 'lane' : `zone ${swatch}`} x={0} y={-9} width={20} height={10} />
              : swatch === 'traffic'
                ? <><circle className="in-traffic" cx={10} cy={-4} r={(fontSize + 3) * .62} /><Icon kind="bike" x={10} y={-4} size={fontSize + 3} /></>
                : <Icon kind={swatch} x={10} y={-4} size={fontSize + 3} />}
            <text x={25} y={0}>{label}</text>
          </g>
        )
      })}
    </g>
  )
})
