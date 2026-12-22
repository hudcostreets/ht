#!/usr/bin/env node
// Screenshot the viz at given (virtual) minutes: `scripts/shots.mjs [-d device] [-o dir] [-u url] [-f] <min>...`
// -d: Playwright device name (e.g. 'Pixel 7'); default: 1280x900 desktop.
// -f: full page (default: just the `.viz` element, or the top of the page if absent).
import { chromium, devices } from '@playwright/test'
import { mkdirSync } from 'node:fs'
import { parseArgs } from 'node:util'

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    device: { type: 'string', short: 'd' },
    full: { type: 'boolean', short: 'f' },
    out: { type: 'string', short: 'o', default: 'tmp/shots' },
    url: { type: 'string', short: 'u', default: 'http://localhost:3173/' },
    theme: { type: 'string', short: 't', default: 'dark' },
    prefix: { type: 'string', short: 'p', default: '' },
  },
})
const { device, full, out, url, theme, prefix } = values
const mins = positionals.length ? positionals : ['0']
mkdirSync(out, { recursive: true })

const browser = await chromium.launch()
const ctx = await browser.newContext(device ? { ...devices[device] } : { viewport: { width: 1280, height: 900 }, deviceScaleFactor: 2 })
await ctx.addInitScript(t => localStorage.setItem('ht-theme', t), theme)
const page = await ctx.newPage()
page.on('pageerror', e => console.error('pageerror:', e.message))
const tag = device ? device.replace(/\s+/g, '-').toLowerCase() : 'dt'
for (const m of mins) {
  const u = new URL(url)
  u.searchParams.set('t', m)
  await page.goto(u.toString())
  await page.waitForTimeout(400)
  const path = `${out}/${prefix}${tag}-${String(m).padStart(2, '0')}.png`
  const viz = full ? null : await page.$('.viz, .tunnel-visualization-svg')
  if (viz) await viz.screenshot({ path })
  else await page.screenshot({ path, fullPage: !!full })
  console.log(path)
}
await browser.close()
