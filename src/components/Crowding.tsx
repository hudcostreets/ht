import { useTip } from '../hooks/useTip'
import { LINKS, PATH_SQ_FT, ROOM_PER_RIDER, SUBWAY_SQ_FT } from '../numbers'
import { A } from './Sections'

const { max } = Math

const KIND = { path: 'PATH, from NJ', subway: 'subway', rail: 'commuter rail' } as const

/** Square feet of train floor per rider entering Manhattan (8–9am), least room first; PATH highlighted. */
export function Crowding() {
  const tip = useTip()
  const top = max(...ROOM_PER_RIDER.map(r => r.sqFt))
  return (
    <div id="crowding" className="appendix-section hbars-section crowding">
      <h2>Room per rider</h2>
      <p className="subtitle">Square feet of floor per rider on trains into Manhattan, 8–9am, 2024; less is more crowded</p>
      <div className="hbars" role="list">
        {ROOM_PER_RIDER.map(({ label, kind, sqFt }) => (
          <div
            key={label}
            className={`row${kind === 'path' ? ' hi' : ''}`}
            role="listitem"
            aria-label={`${label}: ${sqFt} square feet per rider`}
            {...tip(<><b>{label}</b> ({KIND[kind]}): {sqFt} sq ft per rider</>)}
          >
            <span className="name">{label}</span>
            <span className="track">
              <span className="bar" style={{ width: `calc((100% - 72px) * ${sqFt / top})` }} />
              <span className="value">{sqFt} sq ft</span>
            </span>
          </div>
        ))}
      </div>
      <p>
        PATH riders get less room than on any other train into Manhattan: {PATH_SQ_FT} sq ft each, against
        {' '}{SUBWAY_SQ_FT.join('–')} on the subway (<A href={LINKS.pathPhotos}>photos</A>; <A href={LINKS.hbtCrowding}>since 2004</A>, at hbt.hccs.dev).
      </p>
    </div>
  )
}
