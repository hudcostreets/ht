/**
 * The page's URL params, and the view (config and moment) a query names. DOM-free: the share-image Worker reads links
 * with the same definitions the page writes them with.
 */
import { boolParam, enumParam, floatParam, intParam, type Param } from 'use-prms'
import { type Config, DEFAULT_CONFIG, PEN_QUEUES, TRAFFICS } from './model/config'

/** `?t=46.5`: present iff paused (deep links show a fixed moment); tenths of a minute. */
export const tParam: Param<number | null> = {
  encode: t => t === null ? undefined : String(Math.round(t * 10) / 10),
  decode: s => {
    const t = s === undefined ? NaN : parseFloat(s)
    return isNaN(t) ? null : t
  },
}
export const speedParam = floatParam({ default: 2.5, encoding: 'string' })
export const penParam = enumParam(DEFAULT_CONFIG.penQueue, PEN_QUEUES)
export const abreastParam = intParam(DEFAULT_CONFIG.abreast)
export const trafficParam = enumParam(DEFAULT_CONFIG.traffic, TRAFFICS)
export const leadParam = boolParam

/** The scheme options a query sets (`?pen=slots`, `?abreast=2`, `?traffic=jam`, `?lead`), over the defaults. */
export function configOf(
  { penQueue, abreast, traffic, lead }: Pick<Config, 'penQueue' | 'traffic' | 'lead'> & { abreast: number },
): Config {
  return { ...DEFAULT_CONFIG, penQueue, abreast: abreast === 2 ? 2 : 1, traffic, lead }
}

const get = (q: URLSearchParams, key: string) => q.get(key) ?? undefined

/** The view a URL query names: its config, and its moment (`null`: playing). */
export function viewOf(q: URLSearchParams): { cfg: Config, t: number | null } {
  return {
    cfg: configOf({
      penQueue: penParam.decode(get(q, 'pen')),
      abreast: abreastParam.decode(get(q, 'abreast')),
      traffic: trafficParam.decode(get(q, 'traffic')),
      lead: leadParam.decode(get(q, 'lead')),
    }),
    t: tParam.decode(get(q, 't')),
  }
}

/** A view's canonical query (defaults omitted, keys in a fixed order), e.g. for share-image URLs. */
export function viewQuery({ cfg, t }: { cfg: Config, t: number | null }): string {
  const q = new URLSearchParams()
  const set = (key: string, v: string | undefined) => { if (v !== undefined) q.set(key, v) }
  set('t', tParam.encode(t))
  set('pen', penParam.encode(cfg.penQueue))
  set('abreast', abreastParam.encode(cfg.abreast))
  set('traffic', trafficParam.encode(cfg.traffic))
  set('lead', leadParam.encode(cfg.lead))
  return q.toString().replace(/=(?=&|$)/g, '')
}
