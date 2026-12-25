import { ChevronLeft, Pause, Play, StepForward, X } from 'lucide-react'
import { useEffect } from 'react'
import { clock } from '../clock'
import { useClock } from '../lib/kine/react'
import { minLabel } from '../model/config'
import { currentStop, type Stop } from '../tour'

/**
 * The guided tour: playback pauses at each milestone (`Clock` stops), and a toast says what's happening since the latest
 * one. Continue plays on to the next; scrubbing or stepping meanwhile just changes which stop it describes.
 */
export function Tour({ stops, period, onExit }: { stops: Stop[], period: number, onExit: () => void }) {
  useEffect(() => {
    clock.setStops(stops.map(s => s.t))
    return () => clock.setStops([])
  }, [stops])
  const i = useClock(clock, s => currentStop(stops, s.t, period))
  const playing = useClock(clock, s => s.playing)
  const { t, title, body } = stops[i]
  const last = i === stops.length - 1
  const go = (j: number) => { clock.pause(); clock.seek(stops[j].t, { tween: true }) }
  return (
    <div className="tour" role="dialog" aria-label="Guided tour">
      <div className="tour-head">
        <span>{i + 1} of {stops.length} · {minLabel(t)}</span>
        <button className="close" onClick={onExit} aria-label="End the tour"><X size={16} /></button>
      </div>
      <div key={i} className="tour-body" aria-live="polite">
        <h3>{title}</h3>
        <p>{body}</p>
      </div>
      <div className="tour-actions">
        <button onClick={() => go(i - 1)} disabled={i === 0}><ChevronLeft size={15} /> Back</button>
        {playing
          ? <button className="primary" onClick={() => clock.pause()}><Pause size={14} /> Pause</button>
          : last
            ? <>
              <button onClick={() => go(0)}>Again</button>
              <button className="primary" onClick={onExit}>Done</button>
            </>
            : <button className="primary" onClick={() => clock.play()}><Play size={14} /> Continue</button>}
      </div>
    </div>
  )
}

/** A first visit's offer of the tour. */
export function TourInvite({ onStart, onDismiss }: { onStart: () => void, onDismiss: () => void }) {
  return (
    <div className="tour invite" role="dialog" aria-label="Guided tour">
      <p>New here? Step through it: the animation pauses at each phase, and says what's happening.</p>
      <div className="tour-actions">
        <button onClick={onDismiss}>Not now</button>
        <button className="primary" onClick={onStart}><StepForward size={14} /> Step through</button>
      </div>
    </div>
  )
}
