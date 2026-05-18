interface LegendProps {
  /** Top-left corner of the legend group in SVG coordinates. */
  x: number
  y: number
}

/** SVG legend group: green/red rects, car-space, sweep/pace icons. */
export function Legend({ x, y }: LegendProps) {
  return (
    <g transform={`translate(${x}, ${y})`}>
      <text x="0" y="0" fontSize="14" fontWeight="bold" fill="var(--text)" style={{ userSelect: 'none' }}>Legend</text>

      <rect x="0" y="10" width="20" height="10" fill="var(--green-rect)" opacity="0.3" />
      <text x="25" y="19" fontSize="12" fill="var(--text)" style={{ userSelect: 'none' }}>Bike space</text>

      <rect x="0" y="25" width="20" height="10" fill="var(--red-rect)" opacity="0.3" />
      <text x="25" y="34" fontSize="12" fill="var(--text)" style={{ userSelect: 'none' }}>Buffer</text>

      <rect x="0" y="40" width="20" height="10" fill="var(--lane-bg)" />
      <text x="25" y="49" fontSize="12" fill="var(--text)" style={{ userSelect: 'none' }}>Car space</text>

      <text x="10" y="65" fontSize="16" textAnchor="middle" style={{ userSelect: 'none' }}>🚐</text>
      <text x="25" y="65" fontSize="12" fill="var(--text)" style={{ userSelect: 'none' }}>"Sweep" clears stragglers</text>

      <text x="10" y="82" fontSize="16" textAnchor="middle" style={{ userSelect: 'none' }}>🚓</text>
      <text x="25" y="82" fontSize="12" fill="var(--text)" style={{ userSelect: 'none' }}>"Pace car" reopens 🚗 lane</text>
    </g>
  )
}
