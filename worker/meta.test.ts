import { describe, expect, it } from 'vitest'
import { resolveOgMeta, SITE_TITLE } from './meta'

const STATIC_ALT = 'Animated diagram of the Holland Tunnel: east-bound riders mid-tunnel in a green bike space, a sweep van behind them, the pace car waiting to reopen the lane to cars'
const meta = (path: string) => resolveOgMeta(new URL(`https://ht.hccs.dev${path}`), 'abcd1234')

describe('link-preview tags', () => {
  it('bare page: the static share image', () => {
    expect(meta('/')).toEqual({
      title: SITE_TITLE,
      url: 'https://ht.hccs.dev/',
      image: 'https://ht.hccs.dev/og.png?v=abcd1234',
      imageAlt: STATIC_ALT,
    })
  })

  it("a view: its scene's card, at its canonical query (defaults, speed and junk dropped)", () => {
    expect([
      meta('/?t=46.54'),
      meta('/?lead&x=5&traffic=jam&t=49&utm_source=x'),
      meta('/?pen=snake&abreast=1'),
    ]).toEqual([
      {
        title: SITE_TITLE,
        url: 'https://ht.hccs.dev/?t=46.5',
        image: 'https://ht.hccs.dev/og/card.png?t=46.5&v=abcd1234',
        imageAlt: "Diagram of the Holland Tunnel's bike and car lanes at :46.5",
      },
      {
        title: SITE_TITLE,
        url: 'https://ht.hccs.dev/?t=49&traffic=jam&lead',
        image: 'https://ht.hccs.dev/og/card.png?t=49&traffic=jam&lead&v=abcd1234',
        imageAlt: "Diagram of the Holland Tunnel's bike and car lanes at :49, in congested traffic, with a lead car",
      },
      {
        title: SITE_TITLE,
        url: 'https://ht.hccs.dev/',
        image: 'https://ht.hccs.dev/og.png?v=abcd1234',
        imageAlt: STATIC_ALT,
      },
    ])
  })

  it('a playing view with options: its card at the default moment', () => {
    expect(meta('/?abreast=2')).toEqual({
      title: SITE_TITLE,
      url: 'https://ht.hccs.dev/?abreast=2',
      image: 'https://ht.hccs.dev/og/card.png?abreast=2&v=abcd1234',
      imageAlt: "Diagram of the Holland Tunnel's bike and car lanes at :52, riding two abreast",
    })
  })

  it('the guided tour: kept in the link, and named', () => {
    expect([meta('/?tour'), meta('/?tour=&t=50&p=h')].map(({ title, url, image }) => ({ title, url, image }))).toEqual([
      { title: `Guided tour — ${SITE_TITLE}`, url: 'https://ht.hccs.dev/?tour', image: 'https://ht.hccs.dev/og.png?v=abcd1234' },
      {
        title: `How a bike lane for 10 minutes an hour would work — ${SITE_TITLE}`,
        url: 'https://ht.hccs.dev/?t=50&tour&p=h',
        image: 'https://ht.hccs.dev/og/card.png?t=50&v=abcd1234',
      },
    ])
  })

  it("a section: its title; unknown codes ignored", () => {
    expect([meta('/?p=l'), meta('/?t=46&p=c'), meta('/?p=zz')].map(({ title, url }) => ({ title, url }))).toEqual([
      { title: `People per lane-minute: bikes, buses, PATH and cars — ${SITE_TITLE}`, url: 'https://ht.hccs.dev/?p=l' },
      { title: `Crossing the Hudson from NJ, 8–9am — ${SITE_TITLE}`, url: 'https://ht.hccs.dev/?t=46&p=c' },
      { title: SITE_TITLE, url: 'https://ht.hccs.dev/' },
    ])
  })
})
