/** The page's sections (`id`s in page order), with titles for link unfurls. DOM-free, so a Worker can import it too.
 *  The spy (`SectionSpy`) names the section in view as `?p=<code>`, which, unlike a `#fragment`, reaches the server,
 *  so a link to a section can unfurl with its title (as in hbt.hccs.dev). */

export const SECTION_KEY = 'p'

export interface Section {
  id: string
  /** In `?p=`. */
  code: string
  title: string
}

export const SECTIONS: readonly Section[] = [
  { id: 'how', code: 'h', title: 'How a bike lane for 10 minutes an hour would work' },
  { id: 'why', code: 'w', title: 'Why the Holland Tunnel should have a bike lane' },
  { id: 'lanes', code: 'l', title: 'People per lane-minute: bikes, buses, PATH and cars' },
  { id: 'wt', code: 'v', title: 'More bikes than cars per lane-minute: the Jersey City Ward Tour' },
  { id: 'crossings', code: 'c', title: 'Crossing the Hudson from NJ, 8–9am' },
  { id: 'crowding', code: 'r', title: 'Room per rider: PATH is the most crowded train into Manhattan' },
  { id: 'spacetime', code: 's', title: 'Space-time diagram: who gets each lane, when' },
  { id: 'numbers', code: 'n', title: 'About these numbers' },
]

const BY_ID = new Map(SECTIONS.map(s => [s.id, s]))
const BY_CODE = new Map(SECTIONS.map(s => [s.code, s]))

export const SECTION_IDS = SECTIONS.map(s => s.id)
export const SECTION_TITLES: Record<string, string> = Object.fromEntries(SECTIONS.map(s => [s.id, s.title]))

/** A section's `?p=` value. */
export const sectionCode = (id: string) => BY_ID.get(id)?.code ?? id

/** The section a `?p=` value names: a code, or an id (`?p=lanes`, which the spy rewrites to `?p=l`). */
export const sectionId = (value: string) => BY_CODE.get(value)?.id ?? value

/** The section a `?p=` value names, if any. */
export const section = (value: string | null): Section | undefined =>
  value === null ? undefined : BY_ID.get(sectionId(value))
