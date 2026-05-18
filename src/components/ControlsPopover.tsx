import { ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react'

interface ControlsPopoverProps {
  /** Top-left in viewport coords relative to the parent (`position: absolute`). */
  left: number
  top: number
  width: number

  displayTime: number
  isPlaying: boolean
  speed: number
  onStepBack: () => void
  onTogglePlay: () => void
  onStepForward: () => void
  onSpeedChange: (s: number) => void
  onClose: () => void
}

export function ControlsPopover({
  left, top, width,
  displayTime, isPlaying, speed,
  onStepBack, onTogglePlay, onStepForward, onSpeedChange, onClose,
}: ControlsPopoverProps) {
  return (
    <div
      className="controls-popover"
      style={{
        position: 'absolute',
        left: `${left}px`,
        top: `${top}px`,
        width: `${width}px`,
        background: 'var(--bg-surface)',
        color: 'var(--text)',
        border: '2px solid var(--border)',
        borderRadius: '8px',
        padding: '15px',
        boxShadow: 'var(--shadow-md)',
        zIndex: 10000,
        fontSize: '14px',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
        <h3 style={{ margin: 0, fontSize: '14px' }}>Playback Controls</h3>
        <button
          onClick={onClose}
          style={{ background: 'none', border: 'none', fontSize: '18px', cursor: 'pointer', padding: 0, lineHeight: 1, color: 'inherit' }}
        >×</button>
      </div>
      <div className="controls" style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
        <div className="button-group" style={{ display: 'flex', gap: '4px' }}>
          <button onClick={onStepBack} disabled={displayTime === 0}>
            <ChevronLeft size={16} />
          </button>
          <button onClick={onTogglePlay}>
            {isPlaying ? <Pause size={16} /> : <Play size={16} />}
          </button>
          <button onClick={onStepForward} disabled={displayTime === 59}>
            <ChevronRight size={16} />
          </button>
        </div>

        <label style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '13px' }}>
          Speed: {speed}x
          <input
            type="range"
            min="0.5" max="10" step="0.5"
            value={speed}
            onChange={(e) => onSpeedChange(parseFloat(e.target.value))}
            style={{ flex: 1 }}
          />
        </label>

        <div style={{ marginTop: '5px', fontSize: '12px', color: 'var(--text-muted)', lineHeight: 1.5 }}>
          <div><strong>Keyboard shortcuts:</strong></div>
          <div>Space: Play/Pause</div>
          <div>←/→: Step ±1 minute</div>
          <div>⌥←/→: Step ±0.1 minute</div>
        </div>
      </div>
    </div>
  )
}
