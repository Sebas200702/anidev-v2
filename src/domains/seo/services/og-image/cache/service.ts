/**
 * Cached Open Graph image service.
 *
 * @module domains/seo/services/og-image/cache
 * @remarks Rendered PNGs are stored in the on-disk media cache
 * (`mediaCache.setFromUrl`, LRU under `MEDIA_CACHE_DIR`), keyed by a
 * synthetic `og:<template version>:...` string, so they survive restarts and
 * share its eviction budget. Concurrent requests for one card share a single
 * render (`singleFlight`) and renders are queued behind the image
 * optimization limiter: they are CPU bound.
 */
import { singleFlight } from '@lib/cache/single-flight'
import { mediaCache } from '@media/cache'
import { runOptimization } from '@media/utils/image/concurrency-limit'
import type { OptimizedMedia } from '@media/types/media-types'
import { OG_SECTION_LABELS, OG_TEMPLATE_VERSION } from '@seo/constants/og-image'
import type { OgImageTarget } from '@seo/utils/og-image/params'
import { getOgTabLabel } from '@seo/utils/og-image/tab-label'
import { buildOgNav } from '@seo/utils/og-image/nav'
import { logger } from '@utils/logger-util'
import { loadOgExtraSource, loadOgSource } from '../loaders'
import { loadOgArt, loadOgAvatars, loadOgBanner } from '../poster'
import { renderOgImage } from '../render'
import type { OgCard, OgExtra, OgImageHooks } from '../types'
import { DEFAULT_OG_CARD } from './default-card'

const CACHE_OPTIONS = { width: 1200, quality: 100 } as const
const PNG = 'image/png'

const cacheKey = (target: OgImageTarget): string =>
  target.kind === 'default'
    ? `og:${OG_TEMPLATE_VERSION}:default`
    : `og:${OG_TEMPLATE_VERSION}:${target.section}/${target.id}/${target.tab ?? '-'}`

const resolveExtra = async (
  extra: Awaited<ReturnType<typeof loadOgExtraSource>>
): Promise<OgExtra | undefined> => {
  if (!extra) return undefined
  if (extra.kind !== 'avatars') return extra
  const images = await loadOgAvatars(extra.urls)
  return images.length >= 2
    ? { kind: 'avatars', images, label: extra.label }
    : undefined
}

const buildCard = async (target: OgImageTarget): Promise<OgCard> => {
  if (target.kind === 'default') return DEFAULT_OG_CARD
  const { section, id, tab } = target
  const source = await loadOgSource(section, id)
  if (source.unsafe) return DEFAULT_OG_CARD
  const [art, banner, extraSource] = await Promise.all([
    loadOgArt(source.posterUrl, source.shape),
    loadOgBanner(source.backdropUrl),
    loadOgExtraSource(section, id, tab, source),
  ])
  return {
    section,
    kicker: source.kicker ?? OG_SECTION_LABELS[section],
    title: source.title,
    subtitle: source.subtitle,
    facts: source.facts,
    tab,
    tabLabel: getOgTabLabel(section, tab),
    nav: buildOgNav(section, source.stats),
    poster: art?.panel ?? null,
    backdrop: banner ?? art?.backdrop ?? null,
    backdropIsArt: !banner && Boolean(art?.backdrop),
    shape: source.shape,
    genres: tab ? undefined : source.genres,
    cta: tab ? undefined : source.cta,
    stat: source.stat,
    extra: await resolveExtra(extraSource),
  }
}

/**
 * Returns the PNG of a card, rendering it on a cache miss.
 *
 * @param target - Parsed `/og/**` request
 * @param hooks - `onCacheMiss` runs once before a render (miss budget)
 * @throws {OgNotFoundError} The entity does not exist
 * @throws {InfraError} The catalog is unavailable
 */
export const getOgImage = async (
  target: OgImageTarget,
  hooks: OgImageHooks = {}
): Promise<OptimizedMedia> => {
  const key = cacheKey(target)
  const hit = await mediaCache.getFromUrl(key, CACHE_OPTIONS).catch(() => null)
  if (hit) return hit
  return singleFlight(key, async () => {
    await hooks.onCacheMiss?.()
    const card = await buildCard(target)
    const buffer = await runOptimization(() => renderOgImage(card))
    const image: OptimizedMedia = { buffer, mimeType: PNG }
    await mediaCache
      .setFromUrl(key, CACHE_OPTIONS, image)
      .catch((err: unknown) => logger.warn({ err, key }, 'og image not cached'))
    return image
  })
}
