import { A } from "@rdub/base"
import { icons } from '@rdub/icons'
import { ArrowLeftRight } from 'lucide-react'
import { useState, useEffect, useCallback, useRef, useMemo } from 'react'
import { Tooltip } from 'react-tooltip'
import useSessionStorageState from 'use-session-storage-state'
import { AnalogClock } from './AnalogClock'
import { ControlsPopover } from './ControlsPopover'
import { Header } from './Header'
import { Legend } from './Legend'
import { PlaybackGear } from './PlaybackGear'
import { HowSection, WhySection } from './Sections'
import { SpaceTimeRects } from './SpaceTimeRects'
import { Tunnel } from './Tunnel.tsx'
import { LAYOUT, COMPUTED_LAYOUT } from '../models/Constants'
import { getHollandTunnelConfig } from '../models/TunnelConfigs'
import { Tunnels as HT } from '../models/Tunnels'
import './Tunnels.scss'

const Icons = icons({})
const { GitHub, HudCoStreets } = Icons

interface TimelineEntry {
  start: number
  end: number
  label: string
  relStart: number
}

function generateTimeline(tunnel: import('../models/Tunnel').Tunnel): TimelineEntry[] {
  const { offsetMin, penCloseMin, sweepStartMin, paceStartMin, period, officialResetMins } = tunnel.config
  const toAbsolute = (relMin: number) => (relMin + offsetMin) % period
  return [
    { start: toAbsolute(0), end: toAbsolute(penCloseMin), label: 'Bikes enter tunnel', relStart: 0 },
    { start: toAbsolute(penCloseMin), end: toAbsolute(sweepStartMin), label: 'Buffer (before Sweep)', relStart: penCloseMin },
    { start: toAbsolute(sweepStartMin), end: toAbsolute(paceStartMin), label: 'Sweep vehicle', relStart: sweepStartMin },
    { start: toAbsolute(paceStartMin), end: toAbsolute(paceStartMin + officialResetMins), label: 'Pace car (cars resume)', relStart: paceStartMin },
    { start: toAbsolute(paceStartMin + officialResetMins), end: toAbsolute(period), label: 'Normal traffic (cars)', relStart: paceStartMin + officialResetMins },
  ]
}

/** Position of the playback gear and the controls popover under it.
 *  Centralized so the gear (in SVG) and the popover (in DOM) stay in sync. */
function computeGearLayout(
  vw: number,
  ebTunnelY: number,
  legendX: number,
  legendY: number,
): { gearX: number, gearY: number, gearSize: number, popoverLeft: number, popoverTop: number, popoverWidth: number } {
  let gearX: number, gearY: number, gearSize: number
  if (vw <= 500) {
    gearX = legendX + 68
    gearY = legendY - 6
    gearSize = 20
  } else {
    const ebTunnelBottom = ebTunnelY + LAYOUT.LANE_HEIGHT * 2
    const sweepTextTop = legendY + 55
    const GEAR_PADDING = 20
    const gearTop = ebTunnelBottom + GEAR_PADDING
    const gearBottom = sweepTextTop - GEAR_PADDING
    gearSize = Math.max(10, gearBottom - gearTop)
    gearY = (gearTop + gearBottom) / 2
    gearX = legendX + 140
  }

  const popoverWidth = vw <= 500 ? 200 : 250
  const popoverLeft = gearX - popoverWidth / 2
  const gap = vw <= 500 ? 3 : -5
  const popoverTop = gearY + gearSize / 2 + 2 + gap
  return { gearX, gearY, gearSize, popoverLeft, popoverTop, popoverWidth }
}

export function Tunnels() {
  const [windowSize, setWindowSize] = useState({ width: window.innerWidth, height: window.innerHeight })

  useEffect(() => {
    let resizeTimer: ReturnType<typeof setTimeout>
    const handleResize = () => {
      clearTimeout(resizeTimer)
      resizeTimer = setTimeout(() => {
        setWindowSize({ width: window.innerWidth, height: window.innerHeight })
      }, 100)
    }
    window.addEventListener('resize', handleResize)
    window.addEventListener('orientationchange', handleResize)
    return () => {
      window.removeEventListener('resize', handleResize)
      window.removeEventListener('orientationchange', handleResize)
      clearTimeout(resizeTimer)
    }
  }, [])

  const tunnels = useMemo(() => new HT(getHollandTunnelConfig()), [windowSize.width])
  const { eb, wb } = tunnels

  // Initial time from URL param (?t=…); pauses if present so deep-links are stable.
  const urlParams = new URLSearchParams(window.location.search)
  const urlMinute = urlParams.get('t')
  const initialMinute = urlMinute !== null ? parseFloat(urlMinute) % 60 : 0

  const [currentMinute, setCurrentMinute] = useSessionStorageState<number>('ht-current-minute', { defaultValue: initialMinute })
  const [isPaused, setIsPaused] = useSessionStorageState<boolean>('ht-is-paused', { defaultValue: urlMinute !== null })
  const [speed, setSpeed] = useSessionStorageState<number>('ht-speed', { defaultValue: 2.5 })

  const [displayTime, setDisplayTime] = useState(initialMinute)
  const animationRef = useRef<number | undefined>(undefined)

  const [targetTime, setTargetTime] = useState(initialMinute)
  const [isTransitioning, setIsTransitioning] = useState(false)
  const [showDecimal, setShowDecimal] = useState(false)
  const [timelineDirection, setTimelineDirection] = useState<'east' | 'west'>('east')

  const videoRef = useRef<HTMLVideoElement>(null)
  const hasPlayedRef = useRef(false)

  const [showControls, setShowControls] = useState(false)
  const [controlsSticky, setControlsSticky] = useState(false)

  // Auto-play the Ward Tour video the first time it scrolls into view.
  useEffect(() => {
    const video = videoRef.current
    if (!video) return
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting && !hasPlayedRef.current) {
            video.play().catch(err => console.log('Auto-play prevented:', err))
            hasPlayedRef.current = true
          }
        })
      },
      { threshold: 0.5 }
    )
    observer.observe(video)
    return () => observer.disconnect()
  }, [])

  // Click-outside-to-dismiss for the sticky (clicked) controls popover.
  useEffect(() => {
    if (!controlsSticky) return
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Element
      if (!target.closest('.controls-popover') && !target.closest('.settings-gear')) {
        setShowControls(false)
        setControlsSticky(false)
      }
    }
    const t = setTimeout(() => document.addEventListener('click', handleClickOutside, true), 100)
    return () => {
      clearTimeout(t)
      document.removeEventListener('click', handleClickOutside, true)
    }
  }, [controlsSticky])

  useEffect(() => {
    const boundedTime = displayTime % 60
    const newMinute = Math.floor(boundedTime) % 60
    if (newMinute !== currentMinute) setCurrentMinute(newMinute)
  }, [displayTime, currentMinute, setCurrentMinute])

  // Animation loop: free run (when playing) or smoothly tween to `targetTime`.
  const animate = useCallback(() => {
    if (!isPaused && !isTransitioning) {
      setDisplayTime(prev => (prev + speed / 60) % 60)
    } else if (isTransitioning) {
      setDisplayTime(prev => {
        let diff = targetTime - prev
        if (diff > 30) diff -= 60
        else if (diff < -30) diff += 60
        if (Math.abs(diff) < 0.01) {
          setIsTransitioning(false)
          return targetTime
        }
        const step = 8 / 60
        if (diff > 0) {
          const newTime = prev + Math.min(step, diff)
          return newTime >= 60 ? newTime - 60 : newTime
        }
        const newTime = prev - Math.min(step, -diff)
        return newTime < 0 ? newTime + 60 : newTime
      })
    }
    animationRef.current = requestAnimationFrame(animate)
  }, [isPaused, isTransitioning, targetTime, speed])

  useEffect(() => {
    animationRef.current = requestAnimationFrame(animate)
    return () => { if (animationRef.current) cancelAnimationFrame(animationRef.current) }
  }, [animate])

  useEffect(() => {
    const handleKeyPress = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        e.preventDefault()
        setIsPaused(prev => !prev)
        setShowDecimal(false)
      } else if ((e.code === 'ArrowRight' || e.code === 'ArrowLeft') && isPaused) {
        e.preventDefault()
        const baseTime = isTransitioning ? targetTime : displayTime
        const inc = e.altKey ? 0.1 : 1
        const dir = e.code === 'ArrowRight' ? 1 : -1
        const newTime = (baseTime + dir * inc + 60) % 60
        setTargetTime(newTime)
        setIsTransitioning(true)
        setShowDecimal(e.altKey)
        const url = new URL(window.location.href)
        url.searchParams.set('t', newTime.toFixed(1))
        window.history.replaceState({}, '', url.toString())
      }
    }
    window.addEventListener('keydown', handleKeyPress)
    return () => window.removeEventListener('keydown', handleKeyPress)
  }, [isPaused, isTransitioning, targetTime, displayTime, setIsPaused])

  const phases = tunnels.getPhases(displayTime)

  const isPlaying = !isPaused
  const togglePlay = () => {
    setIsPaused(prev => !prev)
    setShowDecimal(false)
    const url = new URL(window.location.href)
    if (!isPaused) url.searchParams.set('t', displayTime.toString())
    else url.searchParams.delete('t')
    window.history.replaceState({}, '', url.toString())
  }

  const handleTimelineClick = (minute: number) => {
    setDisplayTime(minute)
    setTargetTime(minute)
    setIsTransitioning(false)
    setIsPaused(true)
    setShowDecimal(false)
    const url = new URL(window.location.href)
    url.searchParams.set('t', minute.toString())
    window.history.replaceState({}, '', url.toString())
  }

  const onGearToggle = useCallback(() => {
    setShowControls(prev => !prev)
    setControlsSticky(prev => !prev)
  }, [])

  // === Layout math (SVG viewBox + legend/gear/clock positions) ============
  const legendSpacing = windowSize.width <= 500 ? 10 : 20
  const legendX = LAYOUT.QUEUE_AREA_WIDTH + eb.config.pen.x + eb.config.pen.w + legendSpacing
  const legendY = eb.config.y + eb.config.pen.y + 10
  const gearLayout = computeGearLayout(windowSize.width, eb.config.y, legendX, legendY)

  const LEGEND_HEIGHT = 82
  const TEXT_PADDING = 5
  const LABEL_HEIGHT = 15
  const legendBottom = legendY + LEGEND_HEIGHT + TEXT_PADDING
  const ebPenBottom = eb.config.y + eb.config.pen.y + eb.config.pen.h + LABEL_HEIGHT
  const clockBottom = Math.max(legendBottom, ebPenBottom)

  const wbPenTop = wb.config.y + wb.config.pen.y
  const contentTop = Math.min(wbPenTop, wb.config.y)
  const TOP_PADDING = 10
  const BOTTOM_PADDING = 10
  const svgViewBoxY = contentTop - TOP_PADDING
  const svgViewBoxHeight = (clockBottom + BOTTOM_PADDING) - svgViewBoxY

  const CLOCK_TOP_OFFSET = windowSize.width <= 500 ? 70 : 65
  const clockTop = eb.config.y + CLOCK_TOP_OFFSET
  let clockSize = clockBottom - clockTop
  if (windowSize.width <= 500) clockSize = Math.min(clockSize, 70)
  const clockX = LAYOUT.QUEUE_AREA_WIDTH + LAYOUT.TUNNEL_WIDTH - clockSize

  // Pull the W/b pen up into the header's negative space on wider viewports.
  const wbPenX = wb.config.pen.x + LAYOUT.QUEUE_AREA_WIDTH
  const HEADER_END_X = 400
  const slideUpMarginTop = (wbPenX < HEADER_END_X || windowSize.width <= 600) ? '0' : '-30px'

  // Global vehicles (sweep + pace) — computed every render; cheap.
  const globalVehicles = tunnels.getAllVehicles(displayTime).filter(v => v.type === 'sweep' || v.type === 'pace')

  return (
    <div className="holland-tunnel">
      <Tooltip id="vehicle-tooltip" style={{ zIndex: 9999 }} />
      <Tooltip id="speed-tooltip" style={{ zIndex: 9999 }} />

      <div className="holland-tunnel-container">
        <Header />
        <div className="tunnel-visualization-svg" style={{ position: 'relative', marginTop: slideUpMarginTop, overflow: 'visible' }}>
          <div style={{ position: 'relative', width: '100%' }}>
            <svg
              key={`svg-${windowSize.width}`}
              width="100%"
              viewBox={`0 ${svgViewBoxY} ${COMPUTED_LAYOUT.SVG_WIDTH} ${svgViewBoxHeight}`}
              preserveAspectRatio="xMidYMid meet"
              style={{ height: 'auto', display: 'block' }}
            >
              <Tunnel dir="west" displayTime={displayTime} phase={phases.west} tunnel={wb} />
              <Tunnel dir="east" displayTime={displayTime} phase={phases.east} tunnel={eb} />

              {/* NJ | NY label between tunnels (hidden on narrow) */}
              {windowSize.width > 500 && (
                <text
                  x={LAYOUT.QUEUE_AREA_WIDTH + LAYOUT.TUNNEL_WIDTH / 2}
                  y={180}
                  fontSize="18" fontWeight="bold"
                  textAnchor="middle" dominantBaseline="middle"
                  fill="var(--text-secondary)" opacity="0.6"
                  style={{ userSelect: 'none' }}
                >NJ | NY</text>
              )}

              {/* Digital "minute" readout */}
              <text
                x={LAYOUT.QUEUE_AREA_WIDTH + LAYOUT.TUNNEL_WIDTH - 10}
                y={180}
                fontSize="22" fontWeight="bold"
                textAnchor="end" dominantBaseline="middle"
                fill="var(--text-secondary)"
                style={{ userSelect: 'none' }}
              >
                :{showDecimal
                  ? displayTime.toFixed(1).padStart(4, '0')
                  : String(Math.floor(displayTime) % 60).padStart(2, '0')}
              </text>

              {/* Sweep + Pace */}
              {globalVehicles.map(v => {
                const { id, dir, pos, type } = v
                const x = pos.x + LAYOUT.QUEUE_AREA_WIDTH
                const y = pos.y
                return (
                  <text
                    key={id}
                    x={x} y={y}
                    fontSize="20"
                    textAnchor="middle" dominantBaseline="middle"
                    opacity={pos.opacity}
                    style={{ userSelect: 'none', cursor: 'pointer' }}
                    transform={dir === 'east' ? `translate(${x * 2},0) scale(-1,1)` : undefined}
                    data-tooltip-id="vehicle-tooltip"
                    data-tooltip-content={type === 'sweep'
                      ? 'Sweep van: Clears the lane for bikes at 12 mph'
                      : 'Pace car: Leads cars back into the lane at 20 mph'}
                  >
                    {type === 'sweep' ? '🚐' : '🚓'}
                  </text>
                )
              })}

              <Legend x={legendX} y={legendY} />
              <PlaybackGear
                x={gearLayout.gearX}
                y={gearLayout.gearY}
                size={gearLayout.gearSize}
                open={showControls}
                onToggle={onGearToggle}
              />

              <AnalogClock minute={displayTime} size={clockSize} x={clockX} y={clockTop} embedded />
            </svg>

            {showControls && (
              <ControlsPopover
                left={gearLayout.popoverLeft}
                top={gearLayout.popoverTop}
                width={gearLayout.popoverWidth}
                displayTime={displayTime}
                isPlaying={isPlaying}
                speed={speed}
                onStepBack={() => setDisplayTime(Math.max(0, displayTime - 1))}
                onTogglePlay={togglePlay}
                onStepForward={() => setDisplayTime(Math.min(59, displayTime + 1))}
                onSpeedChange={setSpeed}
                onClose={() => { setShowControls(false); setControlsSticky(false) }}
              />
            )}
          </div>
        </div>

        <div className="timeline-and-how">
          <div className="timeline-section">
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '10px' }}>
              <h2 style={{ margin: 0 }}>Timeline ({timelineDirection === 'east' ? 'Eastbound' : 'Westbound'})</h2>
              <button
                onClick={() => setTimelineDirection(prev => prev === 'east' ? 'west' : 'east')}
                style={{
                  background: 'none',
                  border: '1px solid var(--border)',
                  color: 'var(--text)',
                  borderRadius: '4px',
                  padding: '2px 6px',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '4px',
                  fontSize: '14px',
                }}
                title="Switch direction"
              ><ArrowLeftRight size={14} /></button>
            </div>
            <ul>
              {generateTimeline(timelineDirection === 'east' ? eb : wb).map((entry, i) => {
                const isCurrentPhase = entry.end > entry.start
                  ? currentMinute >= entry.start && currentMinute < entry.end
                  : currentMinute >= entry.start || currentMinute < entry.end
                return (
                  <li
                    key={i}
                    className={`timeline-item ${isCurrentPhase ? 'current-phase' : ''}`}
                    onClick={() => handleTimelineClick(entry.start)}
                  >
                    :{String(entry.start).padStart(2, '0')}-:{String(entry.end).padStart(2, '0')} - {entry.label}
                  </li>
                )
              })}
            </ul>
          </div>
          <HowSection />
        </div>

        <WhySection />

        <div id="wt" className="appendix-container first">
          <div className="appendix-section with-video">
            <div className="text-content">
              <h2>Appendix: more bikes than cars per lane-minute</h2>
              <p>
                <A href={"https://www.instagram.com/p/DKXr7giSaeK/"}>Here's</A> 2,000 cyclists using 1-2 car lanes in 5 minutes (during <A href={"https://www.bikejc.org/ward-tour"}>the Jersey City Ward Tour</A>).
              </p>
              <p>
                That's more throughput than cars achieve all year (including on highways like JFK and 139), on the one hour per year when bikes can use them safely.
              </p>
            </div>
            <div className="video-content">
              <video
                ref={videoRef}
                controls muted playsInline
                onEnded={() => { if (videoRef.current) videoRef.current.style.opacity = '0.8' }}
                onClick={(e) => {
                  const video = e.currentTarget
                  if (video.ended) {
                    video.currentTime = 0
                    video.style.opacity = '1'
                    video.play()
                  }
                }}
                style={{ maxWidth: '100%', maxHeight: '500px', width: 'auto', height: 'auto', borderRadius: '6px', background: '#000', cursor: 'pointer' }}
              >
                <source src="/wt.mp4" type="video/mp4" />
                Your browser does not support the video tag.
              </video>
            </div>
          </div>
        </div>

        <div id="spacetime" className="appendix-container last">
          <div className="appendix-section">
            <SpaceTimeRects currentMinute={displayTime} eb={eb} wb={wb} />
          </div>
        </div>
      </div>

      <footer className="footer">
        <div className="socials">
          <HudCoStreets className="icon" />
          <GitHub repo="hudcostreets/ht" className="icon" />
          <div className="footer-text">
            <a href="https://hudcostreets.org" target="_blank" rel="noopener noreferrer">Hudson County Complete Streets</a>
            <br />
            <a href="https://github.com/hudcostreets/ht" target="_blank" rel="noopener noreferrer">Code on GitHub</a>
          </div>
        </div>
      </footer>
    </div>
  )
}
