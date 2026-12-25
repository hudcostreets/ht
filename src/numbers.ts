/**
 * Figures the page cites, and their sources.
 *
 * NJ→NY travel is from NYMTC's Hub Bound Travel counts (a fall business day in 2024), as hbt.hccs.dev serves them:
 * people entering Manhattan below 60th St in the inbound peak hour, 8–9am.
 */

const { max, min } = Math

export const LINKS = {
  hbt: 'https://hbt.hccs.dev',
  hbtMap: 'https://hbt.hccs.dev/?p=m',
  hbtMapEmbed: 'https://hbt.hccs.dev/?fs=1',
  hbtChart: 'https://hbt.hccs.dev/?p=c',
  hbtHourly: 'https://hbt.hccs.dev/nyc?p=h',
  hbtCrowding: 'https://hbt.hccs.dev/history?p=r',
  hbtChartImg: 'https://hbt.hccs.dev/scrns/bubble.png',
  hbtMapImg: 'https://hbt.hccs.dev/scrns/map-nj-ny.png',
  hbtRepo: 'https://github.com/hudcostreets/hbt',
  nymtc: 'https://www.nymtc.org/hub-bound-travel',
  pathPhotos: 'https://photos.app.goo.gl/7cL6phf51MSDcBT59',
  wardTourVideo: 'https://www.instagram.com/p/DKXr7giSaeK/',
  wardTour: 'https://www.bikejc.org/ward-tour',
  panynj: 'https://hudcostreets.org/panynj',
} as const

/** NJ→NY, 8–9am, 2024. */
export const NJ_NY = {
  /** Everyone crossing, by every mode. */
  people: 86_590,
  holland: { carRiders: 2_914, cars: 2_410, busRiders: 496, buses: 18, lanes: 2 },
  /** Through its one exclusive bus lane (the XBL). */
  lincolnBus: { riders: 28_883, buses: 609 },
  /** Through one track (one tube per direction). */
  downtownPath: 14_216,
} as const

/** Holland Tunnel bus riders, NJ→NY, 8–9am. */
export const HOLLAND_BUS_RIDERS = { 2019: 1_606, 2024: 496 } as const

/** Bikes entering Manhattan below 60th St, 2024. None cross the Hudson: below the GWB, no crossing allows them. */
export const CBD_BIKES = { peak: 4_492, day: 48_752 } as const

export interface Room {
  /** hbt.hccs.dev's: sector, then line. */
  label: string
  kind: 'path' | 'subway' | 'rail'
  sqFt: number
}

/** Square feet of train floor per rider entering Manhattan below 60th St, 8–9am, 2024, least room first (Hub Bound
 *  Travel, via hbt.hccs.dev's `crowding.json`). Trains only: buses, ferries and the Roosevelt Island tram left out. */
export const ROOM_PER_RIDER: readonly Room[] = [
  { label: 'PATH', kind: 'path', sqFt: 4.67 },
  { label: 'Queens subway', kind: 'subway', sqFt: 6.25 },
  { label: 'NJ rail', kind: 'rail', sqFt: 6.41 },
  { label: '60th St subway express', kind: 'subway', sqFt: 6.75 },
  { label: 'Brooklyn subway', kind: 'subway', sqFt: 7.58 },
  { label: 'Queens rail', kind: 'rail', sqFt: 7.66 },
  { label: '60th St subway local', kind: 'subway', sqFt: 7.84 },
  { label: '60th St rail', kind: 'rail', sqFt: 8.21 },
]

/** Square feet per PATH rider: the least room of any train into Manhattan. */
export const PATH_SQ_FT = ROOM_PER_RIDER.find(r => r.kind === 'path')!.sqFt
const subwaySqFt = ROOM_PER_RIDER.filter(r => r.kind === 'subway').map(r => r.sqFt)
/** The same, for subway riders (by sector and express / local): the least and most room. */
export const SUBWAY_SQ_FT = [min(...subwaySqFt), max(...subwaySqFt)] as const

/** The JC Ward Tour: ~2,000 riders in 5 minutes, on 1–2 car lanes. */
export const WARD_TOUR = { riders: 2_000, mins: 5, lanes: [1, 2] } as const

/** The 3-minute bike "pulse" each hour. */
export const PULSE_MINS = 3

const { holland } = NJ_NY
export const hollandPeople = holland.carRiders + holland.busRiders
/** People per Holland lane in the peak hour. */
export const hollandPerLane = hollandPeople / holland.lanes

export type LaneRate = {
  label: string
  /** People per lane-minute: a value, or a [low, high] range. */
  rate: number | [number, number]
  note: string
  bike?: boolean
}

/** People per lane-minute, NJ→NY, 8–9am (bikes: at the Ward Tour's pace). */
export function laneRates(): LaneRate[] {
  const [lo, hi] = WARD_TOUR.lanes.map(lanes => WARD_TOUR.riders / WARD_TOUR.mins / lanes).sort((a, b) => a - b)
  return [
    {
      label: 'Lincoln Tunnel bus lane',
      rate: NJ_NY.lincolnBus.riders / 60,
      note: `${fmt(NJ_NY.lincolnBus.riders)} riders on ${NJ_NY.lincolnBus.buses} buses, in one lane (the XBL)`,
    },
    {
      label: 'Bikes (Ward Tour pace)',
      rate: [lo, hi],
      note: `${fmt(WARD_TOUR.riders)} riders in ${WARD_TOUR.mins} minutes, on ${WARD_TOUR.lanes.join('–')} car lanes`,
      bike: true,
    },
    {
      label: 'Downtown PATH (one track)',
      rate: NJ_NY.downtownPath / 60,
      note: `${fmt(NJ_NY.downtownPath)} riders through one tube`,
    },
    {
      label: 'Holland Tunnel lane',
      rate: hollandPerLane / 60,
      note: `${fmt(hollandPeople)} people (${fmt(holland.carRiders)} in ${fmt(holland.cars)} cars, ${holland.busRiders} on ${holland.buses} buses), over ${holland.lanes} lanes`,
    },
  ]
}

/** Riders one pulse carries at the Ward Tour's pace, and how many minutes a Holland lane takes to carry as many. */
export function pulse(): { riders: [number, number], hollandMins: [number, number] } {
  const [lo, hi] = laneRates().find(r => r.bike)!.rate as [number, number]
  const riders: [number, number] = [lo * PULSE_MINS, hi * PULSE_MINS]
  const perMin = hollandPerLane / 60
  return { riders, hollandMins: [riders[0] / perMin, riders[1] / perMin] }
}

export const fmt = (n: number) => Math.round(n).toLocaleString('en-US')
export const pct = (n: number, d: number) => `${(100 * n / d).toFixed(1)}%`
