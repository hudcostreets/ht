import { describe, expect, it } from 'vitest'
import { slot } from '../lib/kine'
import { type Config, DEFAULT_CONFIG, schedule } from './config'
import { layout } from './layout'
import { Model } from './model'

// 930px wide: x0 = 100, L = 730 (so 2mi = 730px; cars 146 px/min, sweep 73, pace 121.67).
const m = new Model(layout(930))
const r = (x: number) => Math.round(x * 10) / 10
const keys = (id: 'sweep' | 'pace') => m[id].track.keys.map(({ t, s }) => [r(t), r(s.x), r(s.y), s.phase, s.facing])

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
      return [green.area / T.L, red.area / T.L]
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
    const lane = [m.pace, ...rCars.slice(10)]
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
