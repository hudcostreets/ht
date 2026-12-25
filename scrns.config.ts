import type { Screens } from 'scrns'

// Share image: the title and diagram alone (`?clean`), dark, frozen at :52 (E/b riders mid-tunnel, the sweep behind
// them, the pace car waiting at the entrance).
//   scrns -h 3173 -o public -i '^og$'   # → public/og.png (dev server up)
const screenshots: Screens = {
  og: {
    query: '?clean&t=52',
    width: 1200,
    height: 630,
    selector: 'use[href="#ht-pace"]',
    preScreenshotSleep: 500,
  },
}

export default screenshots
