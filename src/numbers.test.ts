import { describe, expect, it } from 'vitest'
import {
  HOLLAND_BUS_RIDERS, hollandPeople, hollandPerLane, laneRates, NJ_NY, PATH_SQ_FT, pct, pulse, ROOM_PER_RIDER, SUBWAY_SQ_FT,
} from './numbers'

const r1 = (x: number) => Math.round(x * 10) / 10

describe('cited figures', () => {
  it('Holland Tunnel: people, share, people per lane, riders per car, bus decline', () => {
    expect([
      hollandPeople,
      pct(hollandPeople, NJ_NY.people),
      hollandPerLane,
      r1(NJ_NY.holland.carRiders / NJ_NY.holland.cars),
      pct(HOLLAND_BUS_RIDERS[2024] - HOLLAND_BUS_RIDERS[2019], HOLLAND_BUS_RIDERS[2019]),
    ]).toEqual([3_410, '3.9%', 1_705, 1.2, '-69.1%'])
  })

  it('people per lane-minute', () => {
    expect(laneRates().map(({ label, rate }) => [label, typeof rate === 'number' ? r1(rate) : rate])).toEqual([
      ['Lincoln Tunnel bus lane', 481.4],
      ['Bikes (Ward Tour pace)', [200, 400]],
      ['Downtown PATH (one track)', 236.9],
      ['Holland Tunnel lane', 28.4],
    ])
  })

  it('room per rider: PATH has the least of any train, least first', () => {
    const sqFt = ROOM_PER_RIDER.map(r => r.sqFt)
    expect([PATH_SQ_FT, SUBWAY_SQ_FT, [...sqFt].sort((a, b) => a - b)]).toEqual([4.67, [6.25, 7.84], sqFt])
  })

  it('a 3-minute pulse at the Ward Tour pace carries what a Holland lane does in 21–42 minutes', () => {
    const { riders, hollandMins } = pulse()
    expect([riders, hollandMins.map(r1)]).toEqual([[600, 1_200], [21.1, 42.2]])
  })
})
