import { type ReactNode, useCallback, useEffect, useMemo, useState } from 'react'
import { LookupModal, Omnibar, SequenceModal, ShortcutsModal, useActionPair, useActions } from 'use-kbd'
import { boolParam, useUrlState } from 'use-prms'
import { AppSpeedDial } from './AppSpeedDial'
import { clock } from './clock'
import { Header } from './components/Header'
import { HccsLogo } from './components/HccsLogo'
import { GitHubIcon } from './components/SDIcons'
import { Crowding } from './components/Crowding'
import { LaneRates } from './components/LaneRates'
import { SectionSpy } from './components/SectionSpy'
import { AboutNumbers, Crossings, HowSection, WardTour, WhySection } from './components/Sections'
import { SpaceTime } from './components/SpaceTime'
import { Timeline } from './components/Timeline'
import { Tour, TourInvite } from './components/Tour'
import { TipProvider } from './components/Tip'
import { Viz } from './components/Viz'
import type { Options, Playback } from './components/Controls'
import { useClock } from './lib/kine/react'
import type { Config } from './model/config'
import { layout } from './model/layout'
import { Model } from './model/model'
import { LINKS } from './numbers'
import { abreastParam, configOf, leadParam, penParam, speedParam, tParam, trafficParam } from './params'
import { type Stop, tourStops } from './tour'
import './App.scss'

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

function usePlayback(): Playback {
  const [t, setT] = useUrlState('t', tParam)
  const [speed, setSpeed] = useUrlState('x', speedParam)

  // Initialize the clock from the URL once: a `t` pins (pauses) the scene there; otherwise it plays.
  useState(() => {
    if (t !== null) clock.seek(t)
    else if (!reducedMotion()) clock.play()
  })
  useEffect(() => clock.setSpeed(speed), [speed])

  // …then mirror it back: write `t` while paused (incl. where a tween is headed), drop it while playing.
  const paused = useClock(clock, s => s.playing ? null : Math.round(clock.target * 10) / 10)
  useEffect(() => setT(paused), [paused, setT])

  const step = useCallback((dir: 1 | -1, size: number) => {
    clock.pause()
    // Snap to the step's grid: from :46.3, → goes to :47 (or :46.4 with ⌥), ← to :46 (or :46.2).
    const n = clock.target / size
    const next = dir > 0 ? Math.floor(n + 1e-6) + 1 : Math.ceil(n - 1e-6) - 1
    clock.seek(Math.round(next * size * 10) / 10, { tween: true })
  }, [])
  return { speed, setSpeed, step }
}

/**
 * Scheme options in the URL (`?pen=slots`, `?abreast=2`, `?traffic=jam`, `?lead`; omitted when default), and the
 * config they make.
 */
function useOptions(): [Options, Config] {
  const [penQueue, setPenQueue] = useUrlState('pen', penParam)
  const [n, setAbreast] = useUrlState('abreast', abreastParam)
  const [traffic, setTraffic] = useUrlState('traffic', trafficParam)
  const [lead, setLead] = useUrlState('lead', leadParam)
  const abreast = n === 2 ? 2 : 1
  const cfg = useMemo(() => configOf({ penQueue, abreast, traffic, lead }), [penQueue, abreast, traffic, lead])
  return [{ penQueue, setPenQueue, abreast, setAbreast, lead, setLead, traffic, setTraffic }, cfg]
}

function useHotkeys({ step }: Playback) {
  useActions({
    'playback:toggle': {
      label: 'Play / pause',
      group: 'Playback',
      defaultBindings: ['space'],
      handler: () => clock.toggle(),
    },
  })
  useActionPair('playback:step', {
    label: 'Step back / forward 1 min',
    group: 'Playback',
    actions: [
      { defaultBindings: ['left'], handler: () => step(-1, 1) },
      { defaultBindings: ['right'], handler: () => step(1, 1) },
    ],
  })
  useActionPair('playback:fine', {
    label: 'Step back / forward 0.1 min',
    group: 'Playback',
    actions: [
      { defaultBindings: ['alt+left'], handler: () => step(-1, .1) },
      { defaultBindings: ['alt+right'], handler: () => step(1, .1) },
    ],
  })
}

/**
 * The guided tour (`?tour`): on, it pauses at each milestone with a toast (`Tour`). A first visit (not an automated
 * browser's: screenshots stay clean) offers it, until taken or declined.
 */
const TOUR_SEEN = 'ht:tour-seen'

function useTour(stops: Stop[], clean: boolean) {
  const [tour, setTour] = useUrlState('tour', boolParam)
  // A `?tour` link without a time starts at the beginning.
  useState(() => {
    if (tour && !new URLSearchParams(window.location.search).has('t')) {
      clock.pause()
      clock.seek(stops[0].t)
    }
  })
  const [invite, setInvite] = useState(() => !tour && !clean && !navigator.webdriver && !localStorage.getItem(TOUR_SEEN))
  const seen = useCallback(() => {
    localStorage.setItem(TOUR_SEEN, '1')
    setInvite(false)
  }, [])
  const start = useCallback(() => {
    seen()
    clock.pause()
    clock.seek(stops[0].t, { tween: true })
    window.scrollTo({ top: 0, behavior: 'smooth' })
    setTour(true)
  }, [seen, stops, setTour])
  const exit = useCallback(() => {
    setTour(false)
    if (!reducedMotion()) clock.play()
  }, [setTour])
  useActions({
    'tour:start': {
      label: 'Guided tour: step through each phase',
      group: 'Tour',
      keywords: ['tour', 'guide', 'explain', 'step'],
      handler: start,
      enabled: !tour,
    },
    'tour:exit': {
      label: 'End the guided tour',
      group: 'Tour',
      defaultBindings: ['escape'],
      handler: exit,
      enabled: tour,
    },
  })
  return { tour, invite, start, exit, dismiss: seen }
}

const CLEAN_W = 840

/** `?clean`'s page: laid out at `CLEAN_W`, scaled to the viewport's width (following resizes: screenshot tools set the
 *  viewport after loading). */
function Clean({ children }: { children: ReactNode }) {
  const [vw, setVw] = useState(window.innerWidth)
  useEffect(() => {
    const onResize = () => setVw(window.innerWidth)
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])
  return (
    <div className="page clean" style={{ width: CLEAN_W, transform: `scale(${vw / CLEAN_W})` }}>
      <main>{children}</main>
    </div>
  )
}

export default function App() {
  const playback = usePlayback()
  const [options, cfg] = useOptions()
  // `?clean`: the title and diagram alone, for share-image captures (`scrns.config.ts`).
  const [clean] = useUrlState('clean', boolParam)
  useHotkeys(playback)
  // The space-time diagram only uses ratios, so any layout will do (and the tour's stops are to the tenth of a minute).
  const model = useMemo(() => new Model(layout(1000), cfg), [cfg])
  const stops = useMemo(() => tourStops(model), [model])
  const { tour, invite, start, exit, dismiss } = useTour(stops, clean)
  if (clean) {
    return (
      <TipProvider>
        <Clean>
          <Header />
          <Viz cfg={cfg} playback={playback} options={options} clean />
        </Clean>
      </TipProvider>
    )
  }
  return (
    <TipProvider>
      <div className="page">
        <main>
          <Header />
          <Viz cfg={cfg} playback={playback} options={options} />
          <div className="timeline-and-how">
            <Timeline cfg={cfg} onTour={tour ? undefined : start} />
            <HowSection />
          </div>
          <WhySection />
          <LaneRates />
          <WardTour />
          <Crossings />
          <Crowding />
          <div id="spacetime" className="appendix-section">
            <SpaceTime model={model} />
          </div>
          <AboutNumbers />
        </main>
        <footer className="footer">
          <div className="socials">
            <a href="https://hudcostreets.org" target="_blank" rel="noopener noreferrer" aria-label="Hudson County Complete Streets"><HccsLogo /></a>
            <a href="https://github.com/hudcostreets/ht" target="_blank" rel="noopener noreferrer" aria-label="GitHub"><GitHubIcon /></a>
          </div>
          <div className="footer-text">
            <a href="https://hudcostreets.org" target="_blank" rel="noopener noreferrer">Hudson County Complete Streets</a>
            <br />
            <a href="https://github.com/hudcostreets/ht" target="_blank" rel="noopener noreferrer">Code on GitHub</a>
            <br />
            <span className="sources">
              Data: <a href={LINKS.nymtc} target="_blank" rel="noopener noreferrer">NYMTC Hub Bound Travel</a>, via
              {' '}<a href={LINKS.hbt} target="_blank" rel="noopener noreferrer">hbt.hccs.dev</a> (<a href="#numbers">about</a>)
            </span>
          </div>
        </footer>
      </div>
      <SectionSpy />
      {tour
        ? <Tour stops={stops} period={cfg.period} onExit={exit} />
        : invite && <TourInvite onStart={start} onDismiss={dismiss} />}
      <AppSpeedDial />
      <Omnibar />
      <SequenceModal />
      <ShortcutsModal editable />
      <LookupModal />
    </TipProvider>
  )
}
