import { type ReactNode, useEffect, useRef } from 'react'

export function A({ href, children }: { href: string, children: ReactNode }) {
  return href.startsWith('#')
    ? <a href={href}>{children}</a>
    : <a href={href} target="_blank" rel="noopener noreferrer">{children}</a>
}

export function HowSection() {
  return (
    <div className="how-section">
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

export function WhySection() {
  return (
    <div className="why-section">
      <h2>Why</h2>
      <ul>
        <li>It should be possible to walk or bike between Hudson County and NYC (it's not, today)</li>
        <li>No one has a plan to make it possible within 10 years (not acceptable)</li>
        <li><A href="#wt">Bikes can transport more people per lane-minute than cars</A>, deserve a little time to do so</li>
        <li>This will help alleviate <A href="https://photos.app.goo.gl/7cL6phf51MSDcBT59">PATH overcrowding</A>, reduce (e)bikes on crowded PATH trains</li>
        <li><A href="https://github.com/hudcostreets/hudson-transit">The Holland Tunnel is the worst-performing Hudson River crossing</A></li>
        <li><A href="https://hudcostreets.org/panynj">The Port Authority should start piloting this on weekends</A></li>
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
        <h2>Appendix: more bikes than cars per lane-minute</h2>
        <p>
          <A href="https://www.instagram.com/p/DKXr7giSaeK/">Here's</A> 2,000 cyclists using 1-2 car lanes in 5 minutes
          (during <A href="https://www.bikejc.org/ward-tour">the Jersey City Ward Tour</A>).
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
