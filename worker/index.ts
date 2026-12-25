/**
 * ht.hccs.dev on Workers + static Assets: the SPA (`dist/`), with per-view link previews.
 *
 * - Page views get their own `og:*` tags (`HTMLRewriter`): a link to `?t=46&lead` unfurls with that scene, rendered by
 *   `/og/card.png?t=46&lead` (only non-default params, plus `v=<deploy version>` so each deploy busts crawler caches).
 *   A link naming a section (`?p=l`) gets that section's title. Bare `/` keeps the static `public/og.png`.
 * - `/og/card.png`: the page's own diagram components, rendered to SVG on the server (`src/og/card.tsx`) and rasterized
 *   with resvg, cached per URL.
 */
import interRegular from '@expo-google-fonts/inter/400Regular/Inter_400Regular.ttf'
import interBold from '@expo-google-fonts/inter/700Bold/Inter_700Bold.ttf'
import { initWasm, Resvg } from '@resvg/resvg-wasm'
import resvgWasm from '@resvg/resvg-wasm/index_bg.wasm'
import { cardSvg, OG_T } from '../src/og/card'
import { viewOf } from '../src/params'
import { resolveOgMeta } from './meta'

interface Env {
  ASSETS: Fetcher
  CF_VERSION_METADATA: WorkerVersionMetadata
}

let ready: Promise<void> | undefined
const FONTS = [new Uint8Array(interRegular), new Uint8Array(interBold)]

async function renderCard(url: URL): Promise<Response> {
  ready ??= initWasm(resvgWasm)
  await ready
  const { cfg, t } = viewOf(url.searchParams)
  const svg = cardSvg(cfg, t ?? OG_T)
  const png = new Resvg(svg, { font: { fontBuffers: FONTS, defaultFontFamily: 'Inter', loadSystemFonts: false } }).render().asPng()
  return new Response(png, {
    headers: {
      'content-type': 'image/png',
      // Versioned URLs never change; others (hand-made links) may, with the next deploy.
      'cache-control': url.searchParams.has('v') ? 'public, max-age=31536000, immutable' : 'public, max-age=3600',
    },
  })
}

async function handleCard(request: Request, ctx: ExecutionContext): Promise<Response> {
  const cache = caches.default
  const hit = await cache.match(request)
  if (hit) return hit
  const response = await renderCard(new URL(request.url))
  ctx.waitUntil(cache.put(request, response.clone()))
  return response
}

function notFound(): Response {
  return new Response('not found', { status: 404, headers: { 'content-type': 'text/plain', 'cache-control': 'no-store' } })
}

const setContent = (value: string): HTMLRewriterElementContentHandlers => ({
  element(el) { el.setAttribute('content', value) },
})

export default {
  async fetch(request, env, ctx): Promise<Response> {
    const url = new URL(request.url)
    if (url.pathname === '/og/card.png') return handleCard(request, ctx)
    const response = await env.ASSETS.fetch(request)
    const html = (response.headers.get('content-type') ?? '').includes('text/html')
    // A missing hashed build file gets the SPA's `index.html`: a 404 instead, so nothing caches HTML as a chunk.
    if (url.pathname.startsWith('/assets/') || url.pathname.startsWith('/og/')) return html ? notFound() : response
    if (!html) return response
    // `wrangler dev` has no version id.
    const meta = resolveOgMeta(url, env.CF_VERSION_METADATA.id.slice(0, 8) || 'dev')
    return new HTMLRewriter()
      .on('title', { element(el) { el.setInnerContent(meta.title) } })
      .on('meta[property="og:title"], meta[property="twitter:title"], meta[name="title"]', setContent(meta.title))
      .on('meta[property="og:url"], meta[property="twitter:url"]', setContent(meta.url))
      .on('meta[property="og:image"], meta[property="twitter:image"]', setContent(meta.image))
      .on('meta[property="og:image:alt"], meta[property="twitter:image:alt"]', setContent(meta.imageAlt))
      .transform(response)
  },
} satisfies ExportedHandler<Env>
