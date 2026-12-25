import { describe, expect, it } from 'vitest'
import { DEFAULT_CONFIG } from '../model/config'
import { cardAlt } from './card'

describe('share card', () => {
  it('alt text names the moment and any options', () => {
    expect([
      cardAlt(DEFAULT_CONFIG, 52),
      cardAlt(DEFAULT_CONFIG, 46.54),
      cardAlt({ ...DEFAULT_CONFIG, penQueue: 'slots', abreast: 2, traffic: 'jam', lead: true }, 49),
    ]).toEqual([
      "Diagram of the Holland Tunnel's bike and car lanes at :52",
      "Diagram of the Holland Tunnel's bike and car lanes at :46.5",
      "Diagram of the Holland Tunnel's bike and car lanes at :49, riders waiting in slots, riding two abreast, in congested traffic, with a lead car",
    ])
  })
})
