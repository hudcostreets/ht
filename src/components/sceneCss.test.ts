import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { DARK, TOKENS } from './sceneCss'

describe('sceneCss', () => {
  it("DARK is theme.scss's dark (`:root`) palette", () => {
    const scss = readFileSync(new URL('../theme.scss', import.meta.url), 'utf8')
    const root = scss.slice(scss.indexOf(':root {'), scss.indexOf('}', scss.indexOf(':root {')))
    const vars = Object.fromEntries([...root.matchAll(/--([\w-]+):\s*([^;]+);/g)].map(([, k, v]) => [k, v.trim()]))
    expect(Object.fromEntries(TOKENS.map(k => [k, vars[k]]))).toEqual(DARK)
  })
})
