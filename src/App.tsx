import { type ReactNode, useCallback, useEffect, useMemo, useState } from 'react'
import { LookupModal, Omnibar, SequenceModal, ShortcutsModal, useActionPair, useActions } from 'use-kbd'
import { boolParam, enumParam, floatParam, intParam, type Param, useUrlState } from 'use-prms'
import { AppSpeedDial } from './AppSpeedDial'
import { clock } from './clock'
import { Header } from './components/Header'
import { HccsLogo } from './components/HccsLogo'
import { GitHubIcon } from './components/SDIcons'
import { LaneRates } from './components/LaneRates'
import { SectionSpy } from './components/SectionSpy'
import { AboutNumbers, Crossings, HowSection, WardTour, WhySection } from './components/Sections'
import { SpaceTime } from './components/SpaceTime'
import { Timeline } from './components/Timeline'
import { TipProvider } from './components/Tip'
import { Viz } from './components/Viz'
import type { Options, Playback } from './components/Controls'
import { useClock } from './lib/kine/react'
import { type Config, DEFAULT_CONFIG, PEN_QUEUES, TRAFFICS } from './model/config'
import { layout } from './model/layout'
import { Model } from './model/model'
import { LINKS } from './numbers'
import './App.scss'

/** `?t=46.5`: present iff paused (deep links show a fixed moment); tenths of a minute. */
const tParam: Param<number | null> = {
  encode: t => t === null ? undefined : String(Math.round(t * 10) / 10),
  decode: s => {
    const t = s === undefined ? NaN : parseFloat(s)
    return isNaN(t) ? null : t
  },
}
const speedParam = floatParam({ default: 2.5, encoding: 'string' })
const penParam = enumParam(DEFAULT_CONFIG.penQueue, PEN_QUEUES)
const abreastParam = intParam(DEFAULT_CONFIG.abreast)
const trafficParam = enumParam(DEFAULT_CONFIG.traffic, TRAFFICS)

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
  const [lead, setLead] = useUrlState('lead', boolParam)
  const abreast = n === 2 ? 2 : 1
  const cfg = useMemo(
    () => ({ ...DEFAULT_CONFIG, penQueue, abreast, traffic, lead }) satisfies Config,
    [penQueue, abreast, traffic, lead],
  )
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
  // The space-time diagram only uses ratios, so any layout will do.
  const model = useMemo(() => new Model(layout(1000), cfg), [cfg])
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
            <Timeline cfg={cfg} />
            <HowSection />
          </div>
          <WhySection />
          <LaneRates />
          <WardTour />
          <Crossings />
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
      <AppSpeedDial />
      <Omnibar />
      <SequenceModal />
      <ShortcutsModal editable />
      <LookupModal />
    </TipProvider>
  )
}
