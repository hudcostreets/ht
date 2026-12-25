import { useTip } from '../hooks/useTip'
import { fmt, laneRates, pulse, PULSE_MINS } from '../numbers'
import { A } from './Sections'

const { max, round } = Math

const show = (rate: number | [number, number]) => typeof rate === 'number' ? fmt(rate) : rate.map(fmt).join('–')

/** People per lane-minute (NJ→NY, 8–9am), as bars; bikes' range (the Ward Tour on 1 or 2 lanes) as a solid bar and a wash. */
export function LaneRates() {
  const tip = useTip()
  const rates = laneRates()
  const top = max(...rates.map(({ rate }) => typeof rate === 'number' ? rate : rate[1]))
  const { riders, hollandMins } = pulse()
  return (
    <div id="lanes" className="appendix-section hbars-section lanes">
      <h2>People per lane-minute</h2>
      <p className="subtitle">NJ→NY, 8–9am, 2024; bikes at the <A href="#wt">Ward Tour</A>'s pace</p>
      <div className="hbars" role="list">
        {rates.map(({ label, rate, note, bike }) => {
          const [lo, hi] = typeof rate === 'number' ? [rate, rate] : rate
          return (
            <div
              key={label}
              className={`row${bike ? ' hi' : ''}`}
              role="listitem"
              aria-label={`${label}: ${show(rate)} people per lane-minute (${note})`}
              {...tip(<><b>{label}</b>: {show(rate)} people per lane-minute<br />{note}</>)}
            >
              <span className="name">{label}</span>
              <span className="track">
                <span className={`bar${hi > lo ? ' to-range' : ''}`} style={{ width: `calc((100% - 72px) * ${lo / top})` }} />
                {hi > lo && <span className="bar range" style={{ width: `calc((100% - 72px) * ${(hi - lo) / top})` }} />}
                <span className="value">{show(rate)}</span>
              </span>
            </div>
          )
        })}
      </div>
      <p>
        At that pace, one {PULSE_MINS}-minute pulse carries {riders.map(fmt).join('–')} riders: as many people as a
        Holland Tunnel lane carries in {hollandMins.map(round).join('–')} minutes (<A href="#numbers">about these numbers</A>).
      </p>
    </div>
  )
}
