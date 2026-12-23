import { flip, FloatingPortal, offset, shift, useClick, useDismiss, useFloating, useInteractions, useRole } from '@floating-ui/react'
import { ChevronLeft, ChevronRight, Pause, Play, Settings } from 'lucide-react'
import { useState } from 'react'
import { clock } from '../clock'
import { useClock } from '../lib/kine/react'
import type { PenQueue, Traffic } from '../model/config'

export type Playback = {
  speed: number
  setSpeed: (speed: number) => void
  step: (dir: 1 | -1, size: number) => void
}

/** Scheme options shown in the popover. */
export type Options = {
  penQueue: PenQueue
  setPenQueue: (q: PenQueue) => void
  abreast: 1 | 2
  setAbreast: (n: number) => void
  lead: boolean
  setLead: (lead: boolean) => void
  traffic: Traffic
  setTraffic: (traffic: Traffic) => void
}

/** Gear button (inside the SVG) that opens a playback-controls popover. */
export function Controls({ x, y, size, playback, options }: { x: number, y: number, size: number, playback: Playback, options: Options }) {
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
            <OptionsBody {...options} />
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

function OptionsBody({ penQueue, setPenQueue, abreast, setAbreast, lead, setLead, traffic, setTraffic }: Options) {
  return (
    <div className="options">
      <Seg label="Pen" value={penQueue} onChange={setPenQueue} choices={[['slots', 'Slots'], ['snake', 'Snake']]} />
      <Seg label="Riders" value={abreast} onChange={setAbreast} choices={[[1, 'Single file'], [2, 'Two abreast']]} />
      <Seg label="Traffic" value={traffic} onChange={setTraffic} choices={[['free', 'Flowing'], ['jam', 'Congested']]} />
      <Seg label="Lead car" value={lead ? 1 : 0} onChange={v => setLead(v === 1)} choices={[[0, 'Off'], [1, 'On']]} />
    </div>
  )
}

/** A labeled segmented control. */
function Seg<T extends string | number>({ label, value, onChange, choices }: {
  label: string
  value: T
  onChange: (v: T) => void
  choices: [T, string][]
}) {
  return (
    <div className="seg" role="radiogroup" aria-label={label}>
      <span>{label}</span>
      {choices.map(([v, name]) => (
        <button key={v} role="radio" aria-checked={v === value} className={v === value ? 'on' : undefined} onClick={() => onChange(v)}>
          {name}
        </button>
      ))}
    </div>
  )
}
