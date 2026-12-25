import { describe, expect, it } from 'vitest'
import { DEFAULT_CONFIG } from './model/config'
import { viewOf, viewQuery } from './params'

const view = (search: string) => {
  const { cfg, t } = viewOf(new URLSearchParams(search))
  const { penQueue, abreast, traffic, lead } = cfg
  return { penQueue, abreast, traffic, lead, t }
}

describe('URL params', () => {
  it('reads a view from a query', () => {
    expect([
      view(''),
      view('?t=46.5'),
      view('?t=52&pen=slots&abreast=2&traffic=jam&lead'),
      view('?abreast=3&traffic=nope&t=x'),
    ]).toEqual([
      { penQueue: 'snake', abreast: 1, traffic: 'free', lead: false, t: null },
      { penQueue: 'snake', abreast: 1, traffic: 'free', lead: false, t: 46.5 },
      { penQueue: 'slots', abreast: 2, traffic: 'jam', lead: true, t: 52 },
      { penQueue: 'snake', abreast: 1, traffic: 'free', lead: false, t: null },
    ])
  })

  it('writes a canonical query: defaults omitted, fixed order', () => {
    expect([
      viewQuery({ cfg: DEFAULT_CONFIG, t: null }),
      viewQuery({ cfg: DEFAULT_CONFIG, t: 46.54 }),
      viewQuery(viewOf(new URLSearchParams('?lead&traffic=jam&abreast=2&pen=slots&t=52&x=5'))),
    ]).toEqual([
      '',
      't=46.5',
      't=52&pen=slots&abreast=2&traffic=jam&lead',
    ])
  })
})
