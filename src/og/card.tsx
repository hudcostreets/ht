import { renderToStaticMarkup } from 'react-dom/server'
import { clock } from '../clock'
import { arrange } from '../components/arrange'
import { ClockFace } from '../components/ClockFace'
import { SUBTITLE, TITLE } from '../components/Header'
import { IconDefs } from '../components/Icons'
import { Legend } from '../components/Legend'
import { Readout, Vehicles, Zones } from '../components/Live'
import { Scene } from '../components/Scene'
import { DARK, sceneCss } from '../components/sceneCss'
import { clockLabel, type Config } from '../model/config'
import { layout } from '../model/layout'
import { Model } from '../model/model'

const { min } = Math

export const CARD = { w: 1200, h: 630 } as const

/** The moment a playing view's card shows (as `public/og.png`, `scrns.config.ts`): E/b riders mid-tunnel. */
export const OG_T = 52

/** A view's minute, as the readout shows it (`:46`, `:46.5`). */
const label = (cfg: Config, t: number) => clockLabel(Math.round(t * 10) / 10, cfg.period, Number.isInteger(Math.round(t * 10) / 10) ? 0 : 1)

/** The card's alt text. */
export function cardAlt(cfg: Config, t: number): string {
  const options = [
    cfg.penQueue === 'slots' && 'riders waiting in slots',
    cfg.abreast === 2 && 'riding two abreast',
    cfg.traffic === 'jam' && 'in congested traffic',
    cfg.lead && 'with a lead car',
  ].filter(Boolean)
  return `Diagram of the Holland Tunnel's bike and car lanes at ${label(cfg, t)}${options.length ? `, ${options.join(', ')}` : ''}`
}

/** Laid out as `?clean` lays out its page (`App.tsx`'s `CLEAN_W`, measured there), and scaled to the card's width. */
const LAYOUT_W = 840
const PAD_X = 100
const TITLE_Y = 42.5
const TITLE_SIZE = 28.8
const SUBTITLE_Y = 72
const SUBTITLE_SIZE = 19.2
const VIZ_TOP = 59.5
const PAD_BOTTOM = 8

/**
 * The share card for a view: `?clean`'s title and diagram at minute `t`, dark, as a standalone 1200×630 SVG (styles
 * inlined, fonts by family name: the rasterizer supplies them). Seeks the app's clock to `t` (server-side, nothing else
 * reads it).
 */
export function cardSvg(cfg: Config, t: number, fontFamily = 'Inter'): string {
  const model = new Model(layout(LAYOUT_W), cfg)
  const a = arrange(model)
  // Fill the width, unless the diagram (with more legend rows) would run off the bottom.
  const s = min(CARD.w / LAYOUT_W, CARD.h / (VIZ_TOP + a.viewBox.h + PAD_BOTTOM))
  const dx = (CARD.w - LAYOUT_W * s) / 2
  clock.pause()
  clock.seek(t)
  const c = DARK
  return renderToStaticMarkup(
    <svg
      xmlns="http://www.w3.org/2000/svg"
      xmlnsXlink="http://www.w3.org/1999/xlink"
      width={CARD.w}
      height={CARD.h}
      viewBox={`0 0 ${CARD.w} ${CARD.h}`}
      fontFamily={fontFamily}
    >
      <style>{sceneCss(c)}</style>
      <rect width={CARD.w} height={CARD.h} fill={c.bg} />
      <g transform={`translate(${dx} 0) scale(${s})`}>
        <text x={PAD_X} y={TITLE_Y} fontSize={TITLE_SIZE} fontWeight="bold" fill={c.text}>{TITLE}</text>
        <text x={PAD_X} y={SUBTITLE_Y} fontSize={SUBTITLE_SIZE} fill={c['text-secondary']}>{SUBTITLE}</text>
        <g transform={`translate(0 ${VIZ_TOP - a.viewBox.y})`}>
          <IconDefs />
          <Scene model={model} />
          <Zones model={model} />
          <Legend {...a.legend} />
          <ClockFace cfg={model.cfg} {...a.clock} />
          <Readout {...a.readout} />
          <Vehicles model={model} />
        </g>
      </g>
    </svg>,
  )
}
