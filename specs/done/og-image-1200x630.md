# Regenerate `og:image` at 1200×630

## Problem

`public/og.png` (served as `https://ht.hccs.dev/og.png`, referenced by `index.html` `og:image` / `twitter:image`) is **810×357** (≈2.27:1), not the standard 1200×630 (1.91:1). The untracked `specs/og-image-and-favicon.md` says "Updated to 1200x630", but the committed image (`a8bed3d new og img`) is still 810×357.

Consequences:
- Unfurlers (Slack, X, Bluesky, iMessage, FB) scale or crop it inconsistently, and it's low-res on retina.
- On [hccs.dev]'s link-tree, cards use a 1200/630 `object-fit: cover` hero, so the sides get cropped ("ound (NJ ← NY)"). It's the weakest card of the six.
- It's a dense, light-mode crop of the lane diagram with the legend and a partial clock cut off at the edges. It doesn't read as a hero image at thumbnail size.

## Change

Produce a 1200×630 `og.png` that reads well at thumbnail size:

1. Add a `scrns.config.ts`, like hbt and jc-taxes, so the image is reproducible: `scrns -h <dev port 3173> -o public -i og`.
2. Capture a **frozen, representative moment** using the existing `?t=<minute>` param (`Tunnels.tsx` reads `t` from `window.location.search`). Pick a minute where the bike cohort is visibly mid-tunnel in the time-shared lane, with the sweep / pace-car visible if possible. That's the image that explains the idea.
3. Prefer a **clean mode** (e.g. `?og` or `?clean`) that hides the SpeedDial, controls, and popovers, and scales text up for thumbnail legibility. See hbt's `262c112` ("Add `?clean` mode for og:image: larger text, no controls, 1200x630").
4. Frame both directions (NJ→NY and NY→NJ) and the NJ | NY divider fully in the frame, with no text clipped at the edges. Include the clock if it fits.
5. Consider dark mode for the capture: the other HCCS OGIs (hbt, jct, crashes) are dark and look cohesive side-by-side on hccs.dev. Light is fine if it reads better.

Keep the filename `public/og.png` so the `index.html` tags and hccs.dev's link (`https://ht.hccs.dev/og.png`) keep working. Add `og:image:width` / `og:image:height` (1200 / 630) and `og:image:alt` to `index.html`.

Optional: convert to JPEG (`public/og.jpg`, `sips -s format jpeg -s formatOptions 85`) per the usual convention, and update `index.html`. If you do, tell the hccs.dev session so it can update `src/links.ts`.

## Also (from `og-image-and-favicon.md`)

- Set the GitHub repo social preview (Settings → Social preview) to the new 1200×630 image.
- Fix that spec's "Current state" / "Done" once this lands, or fold it into this one.

## Done

- `?clean` (`App.tsx`): just the title and diagram (no gear, sections, SpeedDial or modals), laid out at 840px and scaled to the viewport's width, following resizes (scrns sets the viewport after loading). `useWidth` now measures layout width, so the transform doesn't feed back into the layout.
- `scrns.config.ts` (`scrns` 0.4.0, a dev dependency): `scrns -h 3173 -o public -i '^og$'` writes `public/og.png`, 1200×630, dark, at `?clean&t=52`: E/b riders straddling the NJ | NY line in the green bike space, the sweep van behind them, the pace car waiting at the entrance; both directions, the divider, the legend and the clock in frame.
- `index.html`: `og:image:width` / `og:image:height` / `og:image:alt`, and `twitter:image:alt`.
- Kept `og.png` (not `og.jpg`), so hccs.dev's link still works. The png is 113 KB.
- Favicon (from `og-image-and-favicon.md`): `index.html` links `favicon.svg` first (`favicon.ico` stays as the fallback), and a 180×180 `apple-touch-icon.png` (the SVG on the page background, padded).

Left: the GitHub repo's social preview (Settings → Social preview) can only be set in GitHub's UI.

## Verify

- `sips -g pixelWidth -g pixelHeight public/og.png` → 1200 × 630
- After deploy: `curl -sI https://ht.hccs.dev/og.png`, then view it. Also check [hccs.dev]'s Holland Tunnel card: no side cropping, legible at ~400px wide.

[hccs.dev]: https://hccs.dev
