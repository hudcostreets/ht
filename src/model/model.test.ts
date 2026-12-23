import { describe, expect, it } from 'vitest'
import { slot } from '../lib/kine'
import { type Config, DEFAULT_CONFIG, schedule } from './config'
import { layout } from './layout'
import { Model } from './model'

// 930px wide: x0 = 100, L = 730 (so 2mi = 730px; cars 146 px/min, sweep 73, pace 121.67).
const m = new Model(layout(930))
const r = (x: number) => Math.round(x * 10) / 10
const keys = (id: 'sweep' | 'pace') => m.official(id).track.keys.map(({ t, s }) => [r(t), r(s.x), r(s.y), s.phase, s.facing])

describe('layout', () => {
  it('scales margins and tunnel length with width', () => {
    const pick = (w: number) => {
      const { size, x0, L, approach } = layout(w)
      return { size, x0, L, approach }
    }
    expect([412, 700, 930].map(pick)).toEqual([
      { size: 'sm', x0: 52, L: 314, approach: 46 },
      { size: 'md', x0: 70, L: 570, approach: 60 },
      { size: 'lg', x0: 100, L: 730, approach: 100 },
    ])
  })
})

describe('schedule', () => {
  it('lists each tunnel\'s phases, tunnel-relative', () => {
    expect(schedule(DEFAULT_CONFIG).map(({ label, start, end }) => [start, end, label])).toEqual([
      [0, 3, 'Bikes enter tunnel'],
      [3, 5, 'Buffer (before Sweep)'],
      [5, 10, 'Sweep vehicle'],
      [10, 16, 'Pace car (cars resume)'],
      [16, 60, 'Normal traffic (cars)'],
    ])
  })
})

describe('officials', () => {
  // [t, x, y, phase, facing]: wait beside E/b (left margin), queue at the R lane entrance from :45, run through, turn
  // around in the right margin (vertically, outside the lanes), wait beside W/b, and back.
  it('sweep loops through both tunnels once an hour', () => {
    expect(keys('sweep')).toEqual([
      [45, 65, 275, 'waiting', 'right'],
      [45.4, 70, 245, 'queued', 'right'],
      [49.6, 70, 245, 'queued', 'right'],
      [50, 100, 245, 'tunnel', 'right'],
      [60, 830, 245, 'turning around', 'right'],
      [60.5, 865, 245, 'turning around', 'right'],
      [62.7, 865, 85, 'waiting', 'left'],
      [75, 865, 85, 'waiting', 'left'],
      [75.4, 860, 115, 'queued', 'left'],
      [79.6, 860, 115, 'queued', 'left'],
      [80, 830, 115, 'tunnel', 'left'],
      [90, 100, 115, 'turning around', 'left'],
      [90.5, 65, 115, 'turning around', 'left'],
      [92.7, 65, 275, 'waiting', 'right'],
      [105, 65, 275, 'waiting', 'right'],
    ])
  })

  it('pace car follows 5 mins behind, at 20 mph', () => {
    expect(keys('pace')).toEqual([
      [45, 65, 305, 'waiting', 'right'],
      [45.5, 40, 245, 'queued', 'right'],
      [54.5, 40, 245, 'queued', 'right'],
      [55, 100, 245, 'tunnel', 'right'],
      [61, 830, 245, 'turning around', 'right'],
      [61.3, 865, 245, 'turning around', 'right'],
      [62.8, 865, 55, 'waiting', 'left'],
      [75, 865, 55, 'waiting', 'left'],
      [75.5, 890, 115, 'queued', 'left'],
      [84.5, 890, 115, 'queued', 'left'],
      [85, 830, 115, 'tunnel', 'left'],
      [91, 100, 115, 'turning around', 'left'],
      [91.3, 65, 115, 'turning around', 'left'],
      [92.8, 65, 305, 'waiting', 'right'],
      [105, 65, 305, 'waiting', 'right'],
    ])
  })
})

describe('zones', () => {
  const zones = (τ: number) => {
    const z = m.eb.zonesRel(τ)
    return z && Object.fromEntries(Object.entries(z).map(([k, [a, b]]) => [k, [r(a), r(b)]]))
  }
  it('green trails the last car, red trails the sweep, both clear when the pace car exits', () => {
    expect([0, 2, 7, 12, 15.5, 16, 30].map(zones)).toEqual([
      {},
      { green: [0, 292] },
      { green: [146, 730], red: [0, 146] },
      { green: [511, 730], red: [243.3, 511] },
      { red: [669.2, 730] },
      null,
      null,
    ])
  })

  it('bikes get 6.25% of the space-time, the buffer 2.5%', () => {
    const shares = [m.eb, m.wb].map(T => {
      const { green, red } = T.regions()
      return [green.area / T.L, red.area / T.L].map(x => Math.round(x * 1e9) / 1e9)
    })
    expect(shares).toEqual([[7.5, 3], [7.5, 3]])
  })
})

describe('bikes', () => {
  const infos = (m: Model) => m.eb.vehicles.filter(v => v.kind === 'bike').map(v => v.info)
  const enters = (m: Model) => infos(m).map(i => i.replace(/.* enters /, ''))
  const with_ = (cfg: Partial<Config>) => new Model(layout(930), { ...DEFAULT_CONFIG, ...cfg })

  it('queue in the pen, and are released 5/min when it opens', () => {
    expect(infos(m)).toEqual([
      'Bike #1, E/b: arrives :45, enters :48',
      'Bike #2, E/b: arrives :49, enters :45.1',
      'Bike #3, E/b: arrives :53, enters :45.3',
      'Bike #4, E/b: arrives :57, enters :45.6',
      'Bike #5, E/b: arrives :01, enters :45.7',
      'Bike #6, E/b: arrives :05, enters :45.9',
      'Bike #7, E/b: arrives :09, enters :46.2',
      'Bike #8, E/b: arrives :13, enters :46.3',
      'Bike #9, E/b: arrives :17, enters :46.5',
      'Bike #10, E/b: arrives :21, enters :46.8',
      'Bike #11, E/b: arrives :25, enters :46.9',
      'Bike #12, E/b: arrives :29, enters :47.1',
      'Bike #13, E/b: arrives :33, enters :47.4',
      'Bike #14, E/b: arrives :37, enters :47.5',
      'Bike #15, E/b: arrives :41, enters :47.7',
    ])
  })

  it('two abreast: released in pairs, at the same overall rate', () => {
    expect(enters(with_({ abreast: 2 }))).toEqual([
      ':48', ':45.2', ':45.2', ':45.6', ':45.6', ':46', ':46', ':46.4', ':46.4', ':46.8', ':46.8', ':47.2', ':47.2', ':47.6', ':47.6',
    ])
  })

  it('the pen strategy changes how they wait, not when they go', () => {
    for (const abreast of [1, 2] as const) {
      expect(infos(with_({ penQueue: 'slots', abreast }))).toEqual(infos(with_({ penQueue: 'snake', abreast })))
    }
  })

  it('snake: the line holds places q0, q1, … in arrival order', () => {
    // At :44, the 14 who arrived since the last pulse (bikes #2–#15) are waiting; #1 hasn't arrived.
    const waiting = m.live(44)
      .filter(({ vehicle: { kind, dir } }) => kind === 'bike' && dir === 'eb')
      .map(({ vehicle: { id }, s: { x, y } }) => ({ id, x: r(x), y: r(y) }))
    const places = [...Array(14).keys()].map(k => {
      const { x, y } = slot(m.eb.penGrid, k)
      const p = m.eb.toScreen(x, y)
      return { id: `bike-eb-${k + 1}`, x: r(p.x), y: r(p.y) }
    })
    expect(waiting).toEqual(places)
  })

  it('snake: bikes in the pen never overlap', () => {
    for (const abreast of [1, 2] as const) {
      const M = with_({ abreast })
      const { col, row } = M.eb.penGrid
      const near = .7 * Math.min(col.x, row.y)
      const tooClose: string[] = []
      for (let t = 0; t < 60; t += .02) {
        const inPen = M.live(t).filter(({ vehicle: { kind }, s: { phase } }) =>
          kind === 'bike' && ['arriving', 'pen', 'leaving pen'].includes(phase),
        )
        for (let i = 0; i < inPen.length; i++) {
          for (let j = i + 1; j < inPen.length; j++) {
            const [a, b] = [inPen[i], inPen[j]]
            const d = Math.hypot(a.s.x - b.s.x, a.s.y - b.s.y)
            if (d < near) tooClose.push(`${abreast}× ${a.id} / ${b.id} @ ${r(t)}: ${r(d)}px`)
          }
        }
      }
      expect(tooClose).toEqual([])
    }
  })

  it('are at the portal, in the R lane, when they enter', () => {
    // The first keyframe heading downhill is the entrance passage.
    const off = m.eb.vehicles
      .filter(v => v.kind === 'bike')
      .map(v => {
        const { s } = v.track.keys.find(({ s }) => s.phase === 'downhill')!
        return { id: v.id, x: r(s.x), inLane: Math.abs(s.y - 245) <= 7 }
      })
      .filter(({ x, inLane }) => x !== 100 || !inLane)
    expect(off).toEqual([])
  })
})

describe('lead car and traffic', () => {
  const with_ = (cfg: Partial<Config>) => new Model(layout(930), { ...DEFAULT_CONFIG, ...cfg })
  const lead = with_({ lead: true })
  const jam = with_({ traffic: 'jam' })
  const jamLead = with_({ traffic: 'jam', lead: true })
  const leadKeys = (m: Model) => m.official('lead').track.keys.map(({ t, s }) => [r(t), r(s.x), r(s.y), s.phase, s.facing])
  const bikes = (m: Model) => m.eb.vehicles.filter(v => v.kind === 'bike')
  const exits = (m: Model) => bikes(m).map(b => r(b.track.keys.find(k => k.s.phase === 'exit')!.t % 60))
  /** Each bike's span of (sampled) time riding outside the bike space, i.e. in traffic. */
  const inTraffic = (m: Model) => {
    const spans = new Map<string, number[]>()
    for (let t = 45; t < 75; t += .1) {
      for (const b of bikes(m)) {
        for (const { s } of b.track.instancesAt(t, 60)) {
          if ((s.phase === 'downhill' || s.phase === 'uphill') && m.eb.inTraffic(t, s)) {
            spans.set(b.id, [...spans.get(b.id) ?? [], r(t)])
          }
        }
      }
    }
    return [...spans].map(([id, ts]) => [id, ts[0], ts[ts.length - 1]])
  }

  it('pulls up behind the last car, enters just ahead of the riders, and loops like the other officials', () => {
    // [t, x, y, phase, facing]: waits nearest the lane (sweep and pace move out a place), pulls up to the entrance once
    // the :44 car is a gap ahead, enters a gap ahead of the first riders (at :44.8, 24 mph), out at :49.8; the same at
    // W/b.
    expect(leadKeys(lead)).toEqual([
      [43.9, 65, 275, 'waiting', 'right'],
      [44.2, 100, 245, 'tunnel', 'right'],
      [44.8, 100, 245, 'tunnel', 'right'],
      [49.8, 830, 245, 'turning around', 'right'],
      [50, 865, 245, 'turning around', 'right'],
      [51.1, 865, 85, 'waiting', 'left'],
      [73.9, 865, 85, 'waiting', 'left'],
      [74.2, 830, 115, 'tunnel', 'left'],
      [74.8, 830, 115, 'tunnel', 'left'],
      [79.8, 100, 115, 'turning around', 'left'],
      [80, 65, 115, 'turning around', 'left'],
      [81.1, 65, 275, 'waiting', 'right'],
      [103.9, 65, 275, 'waiting', 'right'],
    ])
  })

  it('in flowing traffic, changes nothing for the others; bike space starts at it, a little sooner', () => {
    // The sweep and pace car wait a place further out (so pull in a little later), but run through the same.
    const runs = (m: Model) => (['sweep', 'pace'] as const).map(role => m.official(role).track.keys
      .filter(({ s }) => s.phase === 'tunnel' || s.phase === 'turning around')
      .map(({ t, s }) => [r(t), r(s.x), r(s.y)]))
    expect([bikes(lead).map(b => b.info), exits(lead), runs(lead)]).toEqual([bikes(m).map(b => b.info), exits(m), runs(m)])
    // [green, red] in lane-minutes (7.5 and 3 without it).
    expect([lead.eb, lead.wb].map(T => Object.values(T.regions()).map(({ area }) => r(area / T.L)))).toEqual([[7.7, 3], [7.7, 3]])
  })

  it('congested, without one: bikes outrun the 10 mph traffic downhill, and ride among the cars', () => {
    expect(inTraffic(jam)).toEqual([
      ['bike-eb-1', 45.5, 56.6],
      ['bike-eb-2', 46, 56.8],
      ['bike-eb-3', 46.8, 56.6],
      ['bike-eb-4', 47.3, 56],
      ['bike-eb-5', 47.8, 55.3],
      ['bike-eb-6', 48.6, 54.2],
      ['bike-eb-7', 49.1, 53.6],
      ['bike-eb-8', 49.6, 52.9],
      ['bike-eb-9', 50.4, 51.8],
      ['bike-eb-10', 50.9, 51.2],
    ])
    expect(exits(jam)).toEqual([59.5, 56.6, 56.8, 57.1, 57.2, 57.4, 57.7, 57.8, 58, 58.3, 58.4, 58.6, 58.9, 59, 59.2])
  })

  it('congested, with one: the lead car trails the last car at 10 mph, and bikes never reach traffic', () => {
    // Closes up on the :44 car, then follows it out at 10 mph.
    expect(leadKeys(jamLead).slice(1, 5)).toEqual([
      [44.5, 100, 245, 'tunnel', 'right'],
      [44.8, 100, 245, 'tunnel', 'right'],
      [45, 131.4, 245, 'tunnel', 'right'],
      [56.5, 830, 245, 'turning around', 'right'],
    ])
    expect(inTraffic(jamLead)).toEqual([])
    // Held to the lead car's 10 mph downhill: out 0.4-1.9 mins later than they'd otherwise get there.
    expect(exits(jamLead)).toEqual([59.9, 58.5, 58.6, 58.7, 58.8, 58.9, 59, 59.1, 59.2, 59.3, 59.4, 59.5, 59.6, 59.7, 59.8])
  })

  it('congested: the R lane keeps its order (lead car, bikes, sweep, pace car), with room between', () => {
    for (const [cfg, mm] of [['jam', jam], ['jam+lead', jamLead], ['jam+lead, 2 abreast', with_({ traffic: 'jam', lead: true, abreast: 2 })]] as const) {
      const T = mm.eb
      const u = (s: { x: number, y: number }) => T.frame.toLocal(s).u
      const off = (role: 'lead' | 'sweep' | 'pace', t: number) => {
        const s = mm.officials[role]?.track.at(t)
        return s && (s.phase === 'tunnel' || s.phase === 'queued') ? u(s) : undefined
      }
      const bad: string[] = []
      const gap = mm.lay.queueGap
      for (let t = 45; t < 65; t += .05) {
        const riding = bikes(mm).flatMap(b => b.track.instancesAt(t, 60)).map(({ s }) => s)
          .filter(s => s.phase === 'downhill' || s.phase === 'uphill').map(u)
        const [lead, sweep, pace] = [off('lead', t), off('sweep', t), off('pace', t)]
        if (lead !== undefined && riding.some(b => lead - b < gap - 1e-6)) bad.push(`${cfg}: bike near lead car @ ${r(t)}`)
        if (sweep !== undefined && riding.some(b => b - sweep < gap - 1e-6)) bad.push(`${cfg}: sweep near a bike @ ${r(t)}`)
        if (sweep !== undefined && pace !== undefined && sweep - pace < gap - 1e-6) bad.push(`${cfg}: pace car near sweep @ ${r(t)}`)
      }
      expect(bad).toEqual([])
    }
  })
})

describe('cars', () => {
  const rCars = m.eb.vehicles.filter(v => v.id.startsWith('car-eb-R'))

  it('merge left while the R lane is closed, then follow the pace car back in', () => {
    expect(rCars.slice(8, 13).map(v => v.info)).toEqual([
      'Car, E/b R lane, enters :53 (merges into L lane)',
      'Car, E/b R lane, enters :54 (merges into L lane)',
      'Car, E/b R lane, enters :55 (behind the pace car)',
      'Car, E/b R lane, enters :56',
      'Car, E/b R lane, enters :57',
    ])
  })

  it('never close within the queue gap of the vehicle ahead in the R lane', () => {
    const lane = [m.official('pace'), ...rCars.slice(10)]
    const gap = m.lay.queueGap
    const tooClose: string[] = []
    for (let t = 45; t < 105; t += .05) {
      for (let i = 1; i < lane.length; i++) {
        const [a, b] = [lane[i - 1].track.at(t), lane[i].track.at(t)]
        // Same lane, both in the tunnel or its approaches (not the pace car's turnaround).
        if (!a || !b || a.y !== b.y || a.phase === 'turning around') continue
        if (a.x - b.x < gap - 1e-6) tooClose.push(`${lane[i].id} @ ${r(t)}: ${r(a.x - b.x)}px`)
      }
    }
    expect(tooClose).toEqual([])
  })
})
