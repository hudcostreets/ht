/** The guided tour's stops: one east-bound pulse, milestone by milestone, then west-bound's start. DOM-free. */
import { minLabel, mod } from './model/config'
import type { Model } from './model/model'

export type Stop = {
  /** Clock time (mins), to the tenth (as `?t=` holds it). */
  t: number
  title: string
  body: string
}


/** Each milestone of the scheme (times from the model, so they follow its options), in tour order. */
export function tourStops({ cfg, eb }: Model): Stop[] {
  const { offsets, period, penOpenMins, sweepStart, paceStart, mph, lead, traffic, bikesPerMin, bikesReleasedPerMin, abreast } = cfg
  const o = offsets.eb
  // Up to the tenth (so a stop lands just after its event), wrapped in whole tenths (no float residue)
  const at = (τ: number) => mod(Math.ceil((o + τ) * 10 - 1e-9), period * 10) / 10
  const { L } = eb
  const [firstOut, lastOut] = eb.bikesOut
  const sweepOut = eb.run('sweep').reach(L)!
  const paceOut = eb.run('pace').reach(L)!
  const start = at(-1)
  const rate = `${bikesReleasedPerMin} a minute${abreast === 2 ? ', two abreast' : ''}, for ${penOpenMins} minutes`
  const stops: Stop[] = [
    {
      t: start,
      title: 'How it works',
      body: `Two tubes, west-bound (top) and east-bound, with two lanes each. For ${paceStart} minutes an hour, each right lane is closed to cars, for bikes. It's ${minLabel(start)}: cars use both lanes, and riders wait in the pen at the east-bound entrance (one arrives every ${1 / bikesPerMin} minutes).`,
    },
    {
      t: at(0),
      title: 'The pen opens',
      body: `The right lane closes to cars: those arriving now merge left on the approach. ${lead ? `A lead car follows the last car in, and riders follow it: ${rate}.` : `Riders roll in, ${rate}.`}`,
    },
    {
      t: at(penOpenMins),
      title: 'The pen closes',
      body: `Riders arriving from now on wait for the next pulse, at ${minLabel(o)}. The lane stays closed to cars while the last riders clear the entrance.`,
    },
    {
      t: at(sweepStart),
      title: 'The sweep van enters',
      body: `At ${mph.sweep} mph, behind the last riders, picking up anyone who stops. Ahead of it is bike space (green)${lead ? ', up to the lead car' : ''}; behind it, the lane is a buffer (red) until the pace car.`,
    },
    {
      t: at(paceStart),
      title: 'The pace car enters',
      body: `At ${mph.pace} mph, behind the sweep, and right-lane cars follow it back in: ${paceStart} minutes after the lane closed, it's reopening to cars.`,
    },
    {
      t: at(firstOut),
      title: 'First riders reach Manhattan',
      body: `About ${Math.round(firstOut)} minutes after the pen opened: riders coast down to the midpoint at ${mph.bikeDown} mph, and climb out at ${mph.bikeUp}.${traffic === 'jam' && !lead ? ` Cars are crawling (${mph.carJam} mph), so the first riders caught the last cars on the way down, and ride among them (red halos); a lead car (⚙ options) keeps riders behind traffic.` : ''}`,
    },
    {
      t: at(sweepOut),
      title: 'Last riders out',
      body: `The last riders left at ${minLabel(at(lastOut))}, and the sweep van is right behind them.`,
    },
    {
      t: at(paceOut),
      title: 'Back to normal',
      body: `The pace car leaves, and both lanes carry cars until the next pulse at ${minLabel(o)}. The ${lead ? 'lead car, sweep van and pace car' : 'sweep van and pace car'} turn around, to do the same west-bound.`,
    },
    {
      t: at(offsets.wb - o),
      title: 'West-bound: the same',
      body: `Riders waiting at the Manhattan entrance roll in at ${minLabel(offsets.wb)}, on the same schedule, ${mod(offsets.wb - o, period)} minutes after east-bound's.`,
    },
  ]
  const order = (s: Stop) => mod(s.t - start, period)
  return stops.sort((a, b) => order(a) - order(b))
}

/** The stop whose milestone is latest, at or before clock time `t`. */
export function currentStop(stops: Stop[], t: number, period: number): number {
  let best = 0, bestD = Infinity
  stops.forEach((s, i) => {
    const d = mod(t - s.t + 1e-6, period)
    if (d < bestD) { bestD = d; best = i }
  })
  return best
}
