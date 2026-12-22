# Refactor: animation primitives (`src/lib/kine`) + a thinner model

## Problems with the current code

- **Officials render wrong.** During the 5-min "reset", sweep and pace glide diagonally across both tunnels and their labels (prod `?t=32`, `?t=2`). Pace runs at 24 mph (`pace: { mph: carMph }`), so it reaches the E/b exit at the same moment as the sweep (`?t=0.5`). The concept says it shouldn't catch the sweep, and the legend and tooltip say 20 mph.
- **Every vehicle is always rendered.** All 240 cars and 30 bikes are `<text>` nodes every frame, mostly at opacity 0, parked at "origin" holds. The whole page (How, Why, video, space-time diagram) re-renders every frame because `displayTime` is state in the top-level component.
- **Trajectories are hand-assembled timestamp lists.** `fadedMin = exitingMin + fadeMins`, dedupe and "only add if it doesn't collide after normalization" checks, `Bike.split()` for bikes whose lifecycle exceeds an hour, and special cases such as `spawnMin === paceStartMin`.
- **Direction is threaded everywhere.** Every vehicle multiplies by `d = ±1`, and the pen code branches on `direction === 'west'`.
- **Color zones hard-code transit times.** `sweepTransitMins = 10` and `paceTransitMins = 5` are fixed instead of read from the officials' tracks. The clock slices hard-code `45/48/50` and `15/18/20`.
- **Layout reads `window.innerWidth`** through getters in `Constants.ts`, inside the model.
- **Dark mode is broken in places.** The tunnel labels, the "Bike Pen" label and the "Why" `<h2>` render black on dark, and the space-time diagram keeps hard-coded light colors.
- **Dependencies are out of step** with the other `$hccs` apps. `react-tooltip` and `use-session-storage-state` are used where siblings use `@floating-ui/react` and `use-prms`. `framer-motion` is used only for a no-op, `react-markdown` renders one static block, and `@rdub/base` and `@rdub/icons` are used for two icons that are already inlined in `SDIcons`. The bundle is 684 kB.

## Animation libraries / canvas: decision

The hard part here is scheduling, not tweening: FIFO queues with release windows, merging, pace-following, and lifecycles that wrap a periodic hour. GSAP, Motion and anime.js all have seekable timelines (`tl.seek(t)`), but they are imperative keyframe authoring bound to DOM targets. They would replace about 50 lines of interpolation and none of the queueing. Theatre.js is a hand-authoring editor, and its last release was 0.7 in 2023. Physics engines aren't deterministic under scrubbing.

So the plan is a small, dependency-free kinematics module that computes everything as a pure function of `t`. That keeps scrubbing, `?t=` deep-links, screenshots and tests exact.

**SVG stays.** Once only live vehicles are rendered, about 70 elements are on screen at a time (versus 270 before). Emoji glyphs, CSS theme variables, hover tooltips, crisp scaling and screenshots all come for free. Canvas would add DPR handling, hit-testing and text rendering for no measurable gain at this size. Revisit it if a viz needs more than about 1,000 moving things.

## `src/lib/kine/`: reusable primitives (no React, no domain)

- `pl.ts`: piecewise-linear functions `PL`: `at`, `clip`, `shift`, `addLine`, `reach` (first time a non-decreasing PL reaches a value), `min`/`max` envelopes, `runningMin`, `clamp`, exact `integral`; results are collinear-simplified. Plus `Motion`, a fluent builder for arc length vs. time: `hold(t)`, `go(s, speed)`, `arrive(s, t)`, `arriveBy(s, t, speed)` (wait, then leave just in time), so times derive from distances and speeds.
- `path.ts`: `Path<V>`, a polyline of attributed vertices parameterized by arc length. `compile(motion, t0, t1)` gives an exact keyframed `Track` (keys at the motion's knots and at each vertex passage; vertex attributes like phase and facing are held, positions lerped).
- `track.ts`: `Track<S>`, keyframes `{t, s}` spanning `[start, end)`. Numeric fields are lerped and others are stepped. `at(t)` returns `undefined` outside the span. `instancesAt(t, period)` handles periodic display: a lifecycle longer than one period yields two instances, so no `split()` is needed.
- `queue.ts`: `fifo({arrivals, headway, period, window})` returns departures, slots (position in the backlog at arrival) and waits, solved in periodic steady state by unrolling. Throws if the window can't keep up with arrivals.
- `follow.ts`: Newell car-following on PLs: `u(t) = min(free(t), inf_{τ≤t}[leader(τ) − gap + v·(t − τ)])`.
- `grid.ts`: grid slots (origin, rows, cols, column/row steps), filled row by row.
- `frame.ts`: 2D affine frames (local ↔ screen); `Frame.east`/`Frame.west` flip W/b vs. E/b.
- `clock.ts`: `Clock`, an external store driven by `requestAnimationFrame` (play/pause/speed/seek, with a short eased tween for steps), running only while subscribed and playing/tweening. `react.ts`: `useClock(clock, selector)` via `useSyncExternalStore`, so only subscribers re-render.

## Model (`src/model/`), in a per-tunnel local frame

Each tunnel works in a local frame: `u` runs along travel from the entrance (0) to the exit (L), and `v` is the lateral offset from the median, positive to the right of travel. The R lane is at `v = +laneH/2` and the L lane at `v = −laneH/2`. The frame maps to screen (E/b identity, W/b rotated 180°), so both directions share one code path. The pens differ only in rows and cols.

- **Cars:** L lane at `(k+½)/rate`, R lane at `k/rate`. R-lane arrivals in `[0, paceStart)` drift to the L lane in the approach zone and enter at the gap midpoint. Later R-lane cars follow the previous R-lane vehicle (the pace car first) using `follow`, so they platoon behind the 20 mph pace car until it exits.
- **Bikes:** arrivals every `1/bikesPerMin` go through a `fifo` with an open window `[0, penOpen)` and headway `1/bikesReleasedPerMin`. A bike's pen slot is its index within its busy period. It rides in, holds at its slot, leaves the slot timed to reach the entrance at its departure, goes downhill and uphill, then exits. Bikes alternate lateral offsets within the lane so the peloton is legible.
- **Officials (sweep, pace):** wait at side staging, pull into the R-lane entrance when the pen opens, embark at their start time, transit, then route through the exit-side margin to the other tunnel's side staging instead of crossing the viz diagonally.
- **Zones:** computed from the officials' tracks: green `[sweepU, min(L, v_car·τ)]` and red `[paceU, sweepU]`. The clock slices derive from the schedule.
- **Layout:** a pure function of container width (`ResizeObserver`). The model is rebuilt from it, which is cheap.

## App / deps

- **Add** `@floating-ui/react` (vehicle tooltip, controls popover) and `use-prms` (`t` written to the URL when paused or seeking, and `x` for speed). Use `use-kbd` `useActions` for Space, ←/→ and ⌥←/→, which also puts them in the ShortcutsModal.
- **Drop** `framer-motion`, `react-markdown`, `react-tooltip`, `use-session-storage-state`, `@rdub/base`, `@rdub/icons`, `@rdub/eslint-config` (switch to the flat config hbt and njt use), and `jsdom`.
- **Delete dead files:** `SpaceTimeWheel.tsx`, the stale `Tunnels.css`, `debug_test.ts`, `test_bike_pos.js`, `src/models/Car*.test.ts` (debug `console.log`s), and the unused Vite and React SVGs.
- **CI:** Node 22, pnpm from `packageManager`, run tests before building.

## As built (deviations from the plan above, and things found along the way)

- **Bikes leave the pen through a gate** at its upstream, lane-side corner, then turn into the lane at the portal, so departures file out instead of cutting diagonally across the pen and lane. Moves in and out of the pen run at a speed scaled to the pen's slot pitch, not the tunnel's px/min (on phones the tunnel is short, so tunnel-scaled walking dragged on for minutes).
- **Portal labels** moved to the direction-label row ("14th St", "12th St"), with one "NYC" in the right margin between the tunnels: the old spots beside the lanes are exactly where officials queue and bikes leave the pens.
- **The viz's bleed** into the page margins is `min(100px, (100vw − 100%) / 2)` per side. The old fixed negative margins pushed it past the viewport edge below ~930px wide, clipping "14th St" and fading vehicles.
- **Space-time diagram** rewritten from the model's PLs: exact polygons and areas (91.25% cars, 6.25% bikes, 2.5% buffer), one shared time axis (W/b is no longer mirrored), theme colors, floating-ui tooltips.
- **Footer/SpeedDial HCCS icon**: `SDIcons`' `HccsIcon` was only the logo's outer ring; replaced with the full logo (`HccsLogo`, from `@rdub/icons`' `HudCoStreets`).
- **Theme**: `src/theme.ts` holds the context, hook and helpers; `ThemeContext.tsx` only the provider (fast-refresh lint rule).
- **Tests**: `src/lib/kine/kine.test.ts` (primitives) and `src/model/model.test.ts` (layouts, schedule, official keyframes, zones and areas, pen release times, bikes at the portal on entry, R-lane cars never inside the following gap). Vitest runs in the `node` environment from `vite.config.ts`.
- `scripts/shots.mjs` (Playwright): `scripts/shots.mjs [-d device] [-t theme] [-f] [-o dir] [-p prefix] <min>...`.

## Out of scope (follow-ups)

- OG image at 1200×630 (`specs/og-image-1200x630.md`).
- Moving from GH Pages to a CF Worker with dOGI.
- Extracting `src/lib/kine` into its own package once a second viz uses it.
