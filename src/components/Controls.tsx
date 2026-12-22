import { flip, FloatingPortal, offset, shift, useClick, useDismiss, useFloating, useInteractions, useRole } from '@floating-ui/react'
import { ChevronLeft, ChevronRight, Pause, Play, Settings } from 'lucide-react'
import { useState } from 'react'
import { clock } from '../clock'
import { useClock } from '../lib/kine/react'

export type Playback = {
  speed: number
  setSpeed: (speed: number) => void
  step: (dir: 1 | -1, size: number) => void
}

/** Gear button (inside the SVG) that opens a playback-controls popover. */
export function Controls({ x, y, size, playback }: { x: number, y: number, size: number, playback: Playback }) {
  const [open, setOpen] = useState(false)
  const { refs: { setReference, setFloating }, floatingStyles, context } = useFloating({
    open,
    onOpenChange: setOpen,
    placement: 'bottom',
    middleware: [offset(6), flip(), shift({ padding: 8 })],
  })
  const { getReferenceProps, getFloatingProps } = useInteractions([useClick(context), useDismiss(context), useRole(context)])
  return (
    <>
      <g
        ref={setReference}
        className={`gear${open ? ' open' : ''}`}
        transform={`translate(${x},${y})`}
        role="button"
        aria-label="Playback controls"
        {...getReferenceProps()}
      >
        <circle r={size / 2 + 3} />
        <Settings x={-size / 2} y={-size / 2} size={size} />
      </g>
      {open && (
        <FloatingPortal>
          <div ref={setFloating} className="controls-popover" style={floatingStyles} {...getFloatingProps()}>
            <ControlsBody {...playback} />
          </div>
        </FloatingPortal>
      )}
    </>
  )
}

function ControlsBody({ speed, setSpeed, step }: Playback) {
  const playing = useClock(clock, s => s.playing)
  return (
    <div className="controls">
      <div className="buttons">
        <button onClick={() => step(-1, 1)} aria-label="Back 1 minute"><ChevronLeft size={16} /></button>
        <button onClick={() => clock.toggle()} aria-label={playing ? 'Pause' : 'Play'}>
          {playing ? <Pause size={16} /> : <Play size={16} />}
        </button>
        <button onClick={() => step(1, 1)} aria-label="Forward 1 minute"><ChevronRight size={16} /></button>
      </div>
      <label>
        <span>Speed: {speed}×</span>
        <input type="range" min={.5} max={10} step={.5} value={speed} onChange={e => setSpeed(parseFloat(e.target.value))} />
      </label>
      <div className="hint">
        <kbd>Space</kbd> play/pause, <kbd>←</kbd>/<kbd>→</kbd> ±1 min (<kbd>⌥</kbd>: ±0.1), <kbd>?</kbd> all shortcuts
      </div>
    </div>
  )
}
