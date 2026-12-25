import { describe, expect, it } from 'vitest'
import { layout } from './model/layout'
import { Model } from './model/model'
import { configOf } from './params'
import { currentStop, tourStops } from './tour'

const model = (opts: Partial<Parameters<typeof configOf>[0]> = {}) =>
  new Model(layout(1000), configOf({ penQueue: 'snake', abreast: 1, traffic: 'free', lead: false, ...opts }))

const outline = (m: Model) => tourStops(m).map(({ t, title }) => [t, title])

describe('tour stops', () => {
  it('one east-bound pulse, then west-bound', () => {
    expect(outline(model())).toEqual([
      [44, 'How it works'],
      [45, 'The pen opens'],
      [48, 'The pen closes'],
      [50, 'The sweep van enters'],
      [55, 'The pace car enters'],
      [56.7, 'First riders reach Manhattan'],
      [0, 'Last riders out'],
      [1, 'Back to normal'],
      [15, 'West-bound: the same'],
    ])
  })

  it('follow the options: in a jam, with a lead car, riders get out later', () => {
    expect(outline(model({ traffic: 'jam', lead: true }))).toEqual([
      [44, 'How it works'],
      [45, 'The pen opens'],
      [48, 'The pen closes'],
      [50, 'The sweep van enters'],
      [55, 'The pace car enters'],
      [58.4, 'First riders reach Manhattan'],
      [0.1, 'Last riders out'],
      [1, 'Back to normal'],
      [15, 'West-bound: the same'],
    ])
  })

  it('say what the options change', () => {
    const body = (m: Model, title: string) => tourStops(m).find(s => s.title === title)!.body
    expect([
      body(model(), 'The pen opens'),
      body(model({ lead: true, abreast: 2 }), 'The pen opens'),
      body(model({ traffic: 'jam' }), 'First riders reach Manhattan'),
      body(model(), 'Last riders out'),
    ]).toEqual([
      'The right lane closes to cars: those arriving now merge left on the approach. Riders roll in, 5 a minute, for 3 minutes.',
      'The right lane closes to cars: those arriving now merge left on the approach. A lead car follows the last car in, and riders follow it: 5 a minute, two abreast, for 3 minutes.',
      'About 12 minutes after the pen opened: riders coast down to the midpoint at 15 mph, and climb out at 8. Cars are crawling (10 mph), so the first riders caught the last cars on the way down, and ride among them (red halos); a lead car (⚙ options) keeps riders behind traffic.',
      'The last riders left at :59.5, and the sweep van is right behind them.',
    ])
  })

  it('the current stop is the latest at or before the time', () => {
    const stops = tourStops(model())
    expect([50, 49.9, 30, 0.05, 59.9, 44].map(t => stops[currentStop(stops, t, 60)].title)).toEqual([
      'The sweep van enters',
      'The pen closes',
      'West-bound: the same',
      'Last riders out',
      'First riders reach Manhattan',
      'How it works',
    ])
  })
})
