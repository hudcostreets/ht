import { ArrowLeftRight } from 'lucide-react'
import { useState } from 'react'
import { clock } from '../clock'
import { useClock } from '../lib/kine/react'
import { type Config, clockLabel, type Dir, mod, schedule } from '../model/config'

const name: Record<Dir, string> = { eb: 'Eastbound', wb: 'Westbound' }

export function Timeline({ cfg }: { cfg: Config }) {
  const [dir, setDir] = useState<Dir>('eb')
  const phases = schedule(cfg)
  const offset = cfg.offsets[dir]
  const current = useClock(clock, s => {
    const τ = mod(s.t - offset, cfg.period)
    return phases.findIndex(p => τ >= p.start && τ < p.end)
  })
  return (
    <div className="timeline-section">
      <div className="timeline-head">
        <h2>Timeline ({name[dir]})</h2>
        <button onClick={() => setDir(d => d === 'eb' ? 'wb' : 'eb')} aria-label="Switch direction">
          <ArrowLeftRight size={14} />
        </button>
      </div>
      <ul>
        {phases.map(({ label, start, end }, i) => (
          <li
            key={label}
            className={`timeline-item${i === current ? ' current-phase' : ''}`}
            onClick={() => { clock.pause(); clock.seek(start + offset, { tween: true }) }}
          >
            {clockLabel(start + offset)}–{clockLabel(end + offset)}: {label}
          </li>
        ))}
      </ul>
    </div>
  )
}
