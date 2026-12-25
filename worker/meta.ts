/** Each page view's link-preview tags: its section's title, and a share card of its scene (`/og/card.png`). */
import { cardAlt, OG_T } from '../src/og/card'
import { viewOf, viewQuery } from '../src/params'
import { section, SECTION_KEY, sectionCode } from '../src/sections'

export const SITE_TITLE = 'The Holland Tunnel should have a bike lane for 10mins per hour'
const STATIC_ALT = 'Animated diagram of the Holland Tunnel: east-bound riders mid-tunnel in a green bike space, a sweep van behind them, the pace car waiting to reopen the lane to cars'

export interface OgMeta { title: string, url: string, image: string, imageAlt: string }

export function resolveOgMeta(url: URL, version: string): OgMeta {
  const view = viewOf(url.searchParams)
  const q = viewQuery(view)
  const s = section(url.searchParams.get(SECTION_KEY))
  // The guided tour (`?tour`, a flag), kept in the link
  const tour = url.searchParams.has('tour')
  const search = [q, tour && 'tour', s && `${SECTION_KEY}=${sectionCode(s.id)}`].filter(Boolean).join('&')
  return {
    title: s ? `${s.title} — ${SITE_TITLE}` : tour ? `Guided tour — ${SITE_TITLE}` : SITE_TITLE,
    url: `${url.origin}/${search ? `?${search}` : ''}`,
    // The asset server ignores `v`, which busts crawler caches when `og.png` is regenerated.
    image: q ? `${url.origin}/og/card.png?${q}&v=${version}` : `${url.origin}/og.png?v=${version}`,
    imageAlt: q ? cardAlt(view.cfg, view.t ?? OG_T) : STATIC_ALT,
  }
}
