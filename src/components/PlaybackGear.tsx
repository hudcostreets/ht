import { Settings } from 'lucide-react'

interface PlaybackGearProps {
  /** Center of the gear in SVG coordinates. */
  x: number
  y: number
  /** Diameter (and Settings-icon size) in pixels. */
  size: number
  open: boolean
  onToggle: () => void
}

/** Small gear button in the SVG that opens/closes the playback controls
 *  popover. Positioning is the caller's problem; this component just renders
 *  itself at (x, y). */
export function PlaybackGear({ x, y, size, open, onToggle }: PlaybackGearProps) {
  return (
    <g
      className="settings-gear"
      transform={`translate(${x}, ${y})`}
      onClick={(e) => { e.stopPropagation(); onToggle() }}
      style={{ cursor: 'pointer' }}
    >
      <circle
        cx="0"
        cy="0"
        r={size / 2 + 2}
        fill={open ? 'var(--pen-bg)' : 'var(--bg-surface)'}
        stroke={open ? 'var(--pen-stroke)' : 'var(--border)'}
        strokeWidth={open ? '2' : '1'}
      />
      <Settings
        x={-size / 2}
        y={-size / 2}
        size={size}
        color={open ? 'var(--pen-stroke)' : 'var(--text-muted)'}
      />
    </g>
  )
}
