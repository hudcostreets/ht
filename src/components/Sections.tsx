import { type ReactNode, useEffect, useRef, useState } from 'react'
import { useTip } from '../hooks/useTip'
import {
  CBD_BIKES, fmt, HOLLAND_BUS_RIDERS, hollandPeople, hollandPerLane, LINKS, NJ_NY, PATH_SQ_FT, pct, SUBWAY_SQ_FT,
  WARD_TOUR,
} from '../numbers'

const { round } = Math

export function A({ href, children }: { href: string, children: ReactNode }) {
  return href.startsWith('#')
    ? <a href={href}>{children}</a>
    : <a href={href} target="_blank" rel="noopener noreferrer">{children}</a>
}

export function HowSection() {
  return (
    <div id="how" className="how-section">
      <h2>How</h2>
      <ul>
        <li>Bikes get a 3-minute "pulse" each hour (like catching a train)</li>
        <li>Cars restricted from 1 lane for 10mins (<A href="#spacetime">&lt;10% of total space/time</A>)</li>
        <li>Bikes get 12-15mins to cross</li>
        <li>2 official vehicles:
          <ul>
            <li>"Sweep" van (picks up stragglers)</li>
            <li>"Pace car" (reopens lane to cars)</li>
          </ul>
        </li>
      </ul>
    </div>
  )
}

/** Headline figures: NJ→NY (bikes: every direction), 8–9am, 2024. Each jumps to its section below, or (bikes, which
 *  have none) opens hbt.hccs.dev's hourly counts. */
function Stats() {
  const tip = useTip()
  const tiles = [
    {
      value: pct(hollandPeople, NJ_NY.people),
      label: 'of people crossing from NJ use the Holland Tunnel',
      note: `${fmt(hollandPeople)} of ${fmt(NJ_NY.people)}`,
      href: '#crossings',
    },
    {
      value: fmt(hollandPerLane),
      label: 'people per Holland Tunnel lane',
      note: `Lincoln's one bus lane: ${fmt(NJ_NY.lincolnBus.riders)}`,
      href: '#lanes',
    },
    {
      value: `${PATH_SQ_FT} sq ft`,
      label: 'of floor per PATH rider: the most crowded train into Manhattan',
      note: `subway riders: ${SUBWAY_SQ_FT.map(x => x.toFixed(1)).join('–')}`,
      href: '#crowding',
    },
    {
      value: fmt(CBD_BIKES.peak),
      label: 'bikes ride into Manhattan below 60th St',
      note: 'none across the Hudson below the GWB',
      href: LINKS.hbtHourly,
    },
  ]
  return (
    <div className="stats-row">
      <div className="tiles">
        {tiles.map(({ value, label, note, href }) => {
          const body = <>
            <span className="value">{value}</span>
            <span className="label">{label}</span>
            <span className="note">{note}</span>
          </>
          return href.startsWith('#')
            ? <a key={label} className="tile" href={href}>{body}</a>
            : (
              <a key={label} className="tile" href={href} target="_blank" rel="noopener noreferrer" {...tip('Hourly counts, by mode, at hbt.hccs.dev')}>
                {body}
                <span className="ext" aria-hidden>↗</span>
              </a>
            )
        })}
      </div>
      <p className="caption">
        8–9am on a fall 2024 weekday. Source: <A href={LINKS.nymtc}>NYMTC Hub Bound Travel</A>, via <A href={LINKS.hbt}>hbt.hccs.dev</A>
        {' '}(<A href="#numbers">more</A>)
      </p>
    </div>
  )
}

export function WhySection() {
  const { holland } = NJ_NY
  const busDrop = 1 - HOLLAND_BUS_RIDERS[2024] / HOLLAND_BUS_RIDERS[2019]
  return (
    <div id="why" className="why-section">
      <h2>Why</h2>
      <Stats />
      <ul>
        <li>It should be possible to walk or bike between Hudson County and NYC (it's not, today: no bridge or tunnel allows bikes below the GWB, ~9 miles north)</li>
        <li>No one has a plan to make it possible within 10 years (not acceptable)</li>
        <li><A href="#lanes">Bikes can transport more people per lane-minute than cars</A>, deserve a little time to do so</li>
        <li>This will help alleviate <A href="#crowding">PATH overcrowding</A> (<A href={LINKS.pathPhotos}>photos</A>), reduce (e)bikes on crowded PATH trains</li>
        <li>
          <A href="#crossings">The Holland Tunnel is the worst-performing Hudson River crossing</A>: {(holland.carRiders / holland.cars).toFixed(1)} people
          per car, and {round(100 * busDrop)}% fewer peak-hour bus riders than in 2019
        </li>
        <li><A href={LINKS.panynj}>The Port Authority should start piloting this on weekends</A></li>
      </ul>
    </div>
  )
}

/** hbt.hccs.dev's NJ→NY chart (an image, linking to the live one) and map (loaded on request). */
export function Crossings() {
  const [live, setLive] = useState(false)
  const { holland } = NJ_NY
  return (
    <div id="crossings" className="appendix-section crossings">
      <h2>Crossing the Hudson, 8–9am</h2>
      <p>
        The Holland Tunnel carries {pct(hollandPeople, NJ_NY.people)} of the people crossing from NJ in the morning
        peak: {fmt(hollandPeople)} of {fmt(NJ_NY.people)}, at {(holland.carRiders / holland.cars).toFixed(1)} people per
        car. The Lincoln Tunnel's one bus lane carries {fmt(NJ_NY.lincolnBus.riders)}. From <A href={LINKS.hbt}>hbt.hccs.dev</A>,
        which charts NYMTC's counts of travel into Manhattan.
      </p>
      <div className="figures">
        <figure>
          <a href={LINKS.hbtChart} target="_blank" rel="noopener noreferrer">
            <img src={LINKS.hbtChartImg} width={1200} height={830} loading="lazy" alt="NJ→NY passengers by mode and crossing, 8–9am, 2014–2024: Lincoln Tunnel buses carry about a third; Holland Tunnel cars and buses, under 4%" />
          </a>
          <figcaption>NJ→NY passengers by mode and crossing, 2014–2024 (<A href={LINKS.hbtChart}>interactive</A>)</figcaption>
        </figure>
        <figure>
          {live
            ? <iframe src={LINKS.hbtMapEmbed} title="NJ→NY passenger flows, 8–9am, 2024 (hbt.hccs.dev)" />
            : (
              <button className="poster" onClick={() => setLive(true)} aria-label="Load the interactive map">
                <img src={LINKS.hbtMapImg} width={1200} height={1035} loading="lazy" alt="NJ→NY passenger flows by mode, 8–9am, 2024, mapped" />
                <span className="load">Load the interactive map</span>
              </button>
            )}
          <figcaption>NJ→NY passenger flows, 8–9am, 2024 (<A href={LINKS.hbtMap}>full page</A>)</figcaption>
        </figure>
      </div>
    </div>
  )
}

export function AboutNumbers() {
  const { holland } = NJ_NY
  return (
    <div id="numbers" className="appendix-section about">
      <h2>About these numbers</h2>
      <ul>
        <li>
          Crossings: <A href={LINKS.nymtc}>NYMTC's Hub Bound Travel</A> counts for a fall 2024 weekday, as
          {' '}<A href={LINKS.hbt}>hbt.hccs.dev</A> serves them (<A href={LINKS.hbtRepo}>code and data</A>): people entering
          Manhattan below 60th St, 8–9am (the inbound peak hour).
        </li>
        <li>
          People per lane: the Holland Tunnel's {fmt(hollandPeople)} people ({fmt(holland.carRiders)} in {fmt(holland.cars)} cars,
          {' '}{holland.busRiders} on {holland.buses} buses) over its {holland.lanes} NY-bound lanes; the Lincoln Tunnel's
          {' '}{fmt(NJ_NY.lincolnBus.riders)} bus riders, through its one exclusive bus lane (the XBL); downtown PATH's
          {' '}{fmt(NJ_NY.downtownPath)} riders, through one track.
        </li>
        <li>Room per rider: square feet of train floor per rider entering Manhattan, also from Hub Bound Travel (trains only: buses, ferries and the Roosevelt Island tram are left out).</li>
        <li>
          Bikes: ~{fmt(WARD_TOUR.riders)} riders in {WARD_TOUR.mins} minutes on {WARD_TOUR.lanes.join('–')} car lanes, at
          {' '}<A href={LINKS.wardTour}>the Jersey City Ward Tour</A> (<A href={LINKS.wardTourVideo}>video</A>). An organized
          ride packs tighter than everyday riding: it shows what a lane can carry, not how many riders would come.
        </li>
        <li>
          The animation is illustrative: its speeds and schedule are a proposal, and its traffic is thinned to stay legible
          (1 car per minute per lane; at 8–9am, a Holland Tunnel lane carries about {round(holland.cars / holland.lanes / 60)}).
        </li>
      </ul>
    </div>
  )
}

/** Ward Tour clip: plays (muted) the first time it scrolls into view. */
export function WardTour() {
  const ref = useRef<HTMLVideoElement>(null)
  useEffect(() => {
    const video = ref.current
    if (!video) return
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        video.play().catch(() => {})
        observer.disconnect()
      }
    }, { threshold: .5 })
    observer.observe(video)
    return () => observer.disconnect()
  }, [])
  return (
    <div id="wt" className="appendix-section with-video">
      <div className="text-content">
        <h2>More bikes than cars per lane-minute</h2>
        <p>
          <A href={LINKS.wardTourVideo}>Here's</A> 2,000 cyclists using 1-2 car lanes in 5 minutes
          (during <A href={LINKS.wardTour}>the Jersey City Ward Tour</A>).
        </p>
        <p>
          That's more throughput than cars achieve all year (including on highways like JFK and 139), on the one hour
          per year when bikes can use them safely.
        </p>
      </div>
      <div className="video-content">
        <video
          ref={ref}
          controls
          muted
          playsInline
          onClick={e => {
            const video = e.currentTarget
            if (video.ended) {
              video.currentTime = 0
              video.play()
            }
          }}
        >
          <source src="/wt.mp4" type="video/mp4" />
        </video>
      </div>
    </div>
  )
}
