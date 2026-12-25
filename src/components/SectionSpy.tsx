import { type SectionMode, useSectionSpy } from 'use-prms/sections'
import { SECTION_IDS, SECTION_KEY, SECTION_TITLES, sectionCode, sectionId } from '../sections'

const MODE: SectionMode = { kind: 'param', key: SECTION_KEY, encode: sectionCode, decode: sectionId }
const DESCRIBE = { description: 'The section in view, kept current as you scroll; a link with it opens at that section' }

/** Effect-only: lands a deep link (`?p=l`, or `?p=lanes` / `#lanes`, which become `?p=l`) on its section, and names the
 *  section in view in `?p=` as the reader scrolls (`sections.ts`). */
export function SectionSpy() {
  useSectionSpy({ sections: SECTION_IDS, mode: MODE, titles: SECTION_TITLES, describe: DESCRIBE })
  return null
}
