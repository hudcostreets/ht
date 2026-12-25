/**
 * The diagram's SVG styles, as a `<style>` inside the `<svg>`: one source for the page (colors as the theme's CSS
 * variables, so switching themes stays in CSS) and for renderers without CSS variables (the share-image Worker, given
 * resolved colors). Plain class / descendant selectors only, which resvg supports.
 */

export const TOKENS = [
  'bg', 'bg-surface', 'text', 'text-secondary', 'link', 'lane-bg', 'tunnel-bg', 'double-yellow', 'pen-stroke',
  'green-rect', 'red-rect',
] as const
export type Token = (typeof TOKENS)[number]
export type Colors = Record<Token, string>

/** The theme's CSS variables (`theme.scss`). */
export const CSS_VARS = Object.fromEntries(TOKENS.map(k => [k, `var(--${k})`])) as Colors

/** The dark theme (the default), resolved; `sceneCss.test.ts` checks it against `theme.scss`. */
export const DARK: Colors = {
  'bg': '#1a1a2e',
  'bg-surface': '#16213e',
  'text': '#e0e0e0',
  'text-secondary': '#b8b8c8',
  'link': '#6b9fd4',
  'lane-bg': '#3a3a4a',
  'tunnel-bg': '#14142a',
  'double-yellow': '#d4a017',
  'pen-stroke': '#1976d2',
  'green-rect': '#4caf50',
  'red-rect': '#ef5350',
}

export function sceneCss(c: Colors): string {
  return `
.scene .dir-label { fill: ${c.text}; font-weight: bold; }
.scene .lane { fill: ${c['lane-bg']}; stroke: ${c['tunnel-bg']}; }
.scene .yellow { stroke: ${c['double-yellow']}; stroke-width: 1.5; opacity: .8; }
.scene .midpoint { stroke: #fff; stroke-dasharray: 3 3; opacity: .4; }
.scene .hill, .scene .lane-label { fill: #fff; opacity: .6; dominant-baseline: central; }
.scene .hill { text-anchor: middle; }
.scene .pen { fill: ${c['pen-stroke']}; fill-opacity: .18; stroke: ${c['pen-stroke']}; stroke-width: 2; stroke-dasharray: 5 5; }
.scene .pen-label { fill: ${c['text-secondary']}; text-anchor: middle; }
.scene .place { fill: ${c['text-secondary']}; opacity: .8; }
.scene .nj-ny { fill: ${c['text-secondary']}; opacity: .6; font-size: 18px; font-weight: bold; text-anchor: middle; dominant-baseline: central; }
.zone.green { fill: ${c['green-rect']}; opacity: .3; }
.zone.red { fill: ${c['red-rect']}; opacity: .3; }
.in-traffic { fill: #ef4444; opacity: .45; pointer-events: none; }
.vehicle { text-anchor: middle; dominant-baseline: central; cursor: default; }
.readout { fill: ${c['text-secondary']}; font-weight: bold; text-anchor: end; dominant-baseline: central; font-variant-numeric: tabular-nums; }
.legend text { fill: ${c.text}; }
.legend .title { font-weight: bold; font-size: 1.15em; }
.legend .glyph { text-anchor: middle; }
.legend .lane { fill: ${c['lane-bg']}; }
.clock .face { fill: ${c['bg-surface']}; stroke: ${c['text-secondary']}; stroke-width: 2; }
.clock .tick { stroke: ${c.text}; }
.clock .num { fill: ${c.text}; font-size: 12px; font-weight: bold; text-anchor: middle; }
.clock .hour-hand { stroke: ${c.text}; stroke-width: 4; stroke-linecap: round; }
.clock .minute-hand { stroke: ${c.link}; stroke-width: 3; stroke-linecap: round; }
.clock .hub { fill: ${c.text}; }
`
}
