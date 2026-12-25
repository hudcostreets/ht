# Holland Tunnel Bike Lane Concept Visualization

An interactive visualization of how one of the Holland Tunnel's two lanes in each direction could carry bikes for ~10 minutes of each hour. In each direction, the right (R) lane alternates between car and bike access on a schedule; the left (L) lane always carries cars. Live at https://ht.hccs.dev, served by a Cloudflare Worker (`ht-www`, Workers + static Assets; `wrangler.jsonc`), deployed on push to `main` (`.github/workflows/deploy-worker.yml`).

## Architecture

Everything that moves is a pure function of virtual time `t` (minutes, looping hourly), precomputed when the layout is built. Scrubbing, `?t=` deep links, screenshots and tests are exact.

- `src/lib/kine/`: reusable, domain-free animation primitives (no React):
  - `pl.ts`: piecewise-linear functions (`PL`: envelopes, running min, `reach`, `integral`, `clamp`, composition `f.of(g)`, `inverse`) and `Motion` (arc length vs. time: `go`, `hold`, `arrive`, `arriveBy`).
  - `path.ts`: `Path`, a polyline of attributed vertices; `compile(motion)` gives an exact keyframed `Track`.
  - `track.ts`: `Track<S>` keyframes with a span; `instancesAt(t, period)` shows lifecycles longer than a period twice.
  - `queue.ts`: periodic FIFO (`fifo`) with a release window, headway and batches (the bike pen); `ahead` (when those ahead in line leave: the snake steps).
  - `follow.ts`: Newell car-following, exact on PLs: at a constant free speed (`follow`: cars, officials), or one that varies with position (`followProfile` / `followBound`, via a free-flow travel-time profile: bikes, fast downhill and slow uphill).
  - `grid.ts`, `frame.ts`: grid slots (row-major or `snake`); local ↔ screen frames (`toScreen` / `toLocal`; W/b is E/b rotated 180°).
  - `clock.ts` / `react.ts`: `Clock` (rAF-driven external store: play/pause/speed/seek, and stops: playback pauses exactly at each) and `useClock(clock, selector)`.
- `src/model/`: the scheme, built on `kine`:
  - `config.ts`: physical parameters (`DEFAULT_CONFIG`), `schedule()`, time labels.
  - `layout.ts`: pixel layout as a pure function of the drawing's width.
  - `tunnel.ts`: one direction, in its local frame (`u` along travel from the entrance, `v` right of the median) and tunnel-relative time (0 = pen opens): cars, bikes, pen, the officials' runs (`run(role)`), zones (`zonesAt`, `inTraffic`) and space-time regions (`regions`).
  - `officials.ts`: lead car (optional), sweep van and pace car, one loop per hour through both tunnels (each tunnel's `run` spliced into the loop).
  - `model.ts`: `Model(layout, config)`: both tunnels + officials; `live(t)` lists what's on screen.
- `src/components/`: `Viz` (measures width, builds the `Model`; places the legend, clock and readout with `arrange.ts`), `Scene` (static, memoized), `Live` (`Zones`, `Vehicles`, `Readout`: the per-frame subscribers), `ClockFace`, `Legend`, `Controls` (gear + popover: playback; pen, riders, traffic, lead car options), `Icons` (SVG vehicle symbols), `Timeline`, `SpaceTime`, `Tip` (one shared floating-ui tooltip; hook in `src/hooks/useTip.ts`).
- `src/components/Sections.tsx` (How, Why with headline stat tiles that jump to their sections, the Ward Tour clip, `Crossings`: hbt.hccs.dev's NJ→NY chart image and click-to-load map iframe, `AboutNumbers`), `LaneRates.tsx` (people per lane-minute bars) and `Crowding.tsx` (room per rider on trains into Manhattan); both bar charts share `.hbars-section` styles.
- `src/sections.ts` (DOM-free) + `SectionSpy`: per-section links, `?p=<code>` for the section in view (`use-prms/sections`), so a Worker can unfurl a section link with its title.
- `src/components/sceneCss.ts`: the diagram's SVG styles, a `<style>` in the `<svg>`: theme variables on the page, resolved colors (`DARK`, checked against `theme.scss`) for share cards.
- `src/numbers.ts`: every figure the page cites, vendored from NYMTC Hub Bound Travel (via hbt.hccs.dev's `data/`), with links; derived figures spec'd in `numbers.test.ts`.
- `src/tour.ts` (DOM-free) + `components/Tour.tsx`: the guided tour (`?tour`). `tourStops(model)`: a stop at each milestone of one E/b pulse, then W/b's start, with times from the model (so they follow the options) and what's happening; the clock pauses at each (`Clock.setStops`), and a bottom toast describes the latest (`currentStop`), with Back / Continue (Space) / Done (Esc ends it). A first visit offers it (`TourInvite`; not in automated browsers, so screenshots stay clean; `localStorage` `ht:tour-seen`); the Timeline's "Step through" button and the omnibar start it.
- `src/params.ts`: the URL params, and `viewOf` / `viewQuery` (query ↔ config and moment), DOM-free so the Worker reads links as the page writes them.
- `src/og/card.tsx`: a view's 1200×630 share card: the page's own diagram components rendered to a standalone SVG (`renderToStaticMarkup`, clock seeked to `t`), as `?clean` lays it out.
- `worker/`: the Worker (Workers + static Assets): `meta.ts` rewrites each page view's `og:*` / `twitter:*` tags (section title from `?p=`, `og:image` → `/og/card.png?<canonical view query>&v=<deploy version>`; bare `/` keeps `public/og.png`; `?tour` stays in `og:url`, titled "Guided tour"); `index.ts` serves the card (resvg-wasm, Inter TTFs, edge-cached) and 404s missing `/assets/*`.
- `src/App.tsx`: URL state (`use-prms`: `t` present iff paused; `x` = speed; `pen`, `abreast`, `traffic`, `lead` when not default; `tour`: the guided tour; `clean`: the title and diagram alone, laid out at 840px and scaled to the viewport, for share images) and hotkeys (`use-kbd`).
- `src/clock.ts`: the app's `Clock` singleton.

## Scheme (defaults, `src/model/config.ts`)

- E/b and W/b run the same schedule, offset 30 mins: E/b's pen opens at :45, W/b's at :15. Tunnel-relative:
  - `[0, 3)`: pen open, bikes enter (released 5/min).
  - `[3, 5)`: buffer; `5`: sweep van enters (12 mph); `10`: pace car enters (20 mph), R-lane cars follow it back in.
- Cars: 24 mph (`traffic: 'jam'`: 10 mph), 1/min/lane. R-lane cars arriving while it's closed (`[0, 10)`) merge into the L lane on the approach.
- After the lane closes, everything in it follows the vehicle ahead (Newell): [last car], lead car, bikes (each behind the one `abreast` ahead, at a short gap), sweep, pace car, [cars].
- `lead` (off by default): a lead car pulls up behind the last car and enters a gap ahead of the first riders, so bikes never reach traffic. Without it, in a jam, bikes outrun the last car downhill and ride among cars (drawn with a red halo).
- Bikes: 1 every 4 mins, queue in the pen, released through its gate (FIFO); 15 mph downhill (first half), 8 mph uphill.
  - `penQueue`: `snake` (default: a serpentine line, head at the gate, stepping up as those ahead leave) or `slots` (each waits in the next free spot).
  - `abreast`: 1 (default) or 2 (half-size bikes, released and riding in pairs: a car's footprint holds 2×2).
- Zones (R lane): green (bike space) from the sweep up to the lead car (or a car-speed front leaving the entrance when the pen opens); red (buffer) from the pace car up to the sweep.
- Officials wait beside a tunnel's entrance (front to back, one per row outside the R lane), pull into their places in the R lane (the lead car as soon as the last car is a gap ahead; the others when the pen opens), and turn around through the margins (vertically, never across the lanes).

## Commands

```bash
pnpm install
pnpm dev          # dev server on port 3173 (runs continuously; check whether one's already up first)
pnpm test         # vitest (node env, configured in vite.config.ts)
pnpm lint
pnpm build
scripts/shots.mjs [-d 'Pixel 7'] [-t light] [-f] [-o dir] [-p prefix] <min>...  # Playwright screenshots (dev server must be up)
pnpm scrns -h 3173 -o public -i '^og$'  # share image → public/og.png (1200×630, `?clean&t=52`; `scrns.config.ts`)
pnpm typecheck:worker
pnpm dev:worker   # build, then `wrangler dev` on 3174 (the Worker serving dist/: link previews, /og/card.png?t=46)
pnpm deploy:worker  # build + `wrangler deploy` (CI does this on push: .github/workflows/deploy-worker.yml)
```

## Notes

- All times are virtual minutes; speed is virtual minutes per real second (default 2.5).
- Vehicles are SVG symbols (`Icons.tsx`), drawn facing right and mirrored when heading left; no emoji (they differ by platform, and can't be rasterized server-side).
- Tests are specs: exact-equality on keyframes, zone spans, release times, etc. (`src/lib/kine/kine.test.ts`, `src/model/model.test.ts`).
