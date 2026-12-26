/**
 * Cache of the anime landing payloads.
 *
 * @module domains/anime/cache/anime-landing/cache
 */
import { defineCache } from '@lib/cache/define-cache'
import { CacheTtl } from '@lib/cache/config'
import type { AnimeLanding, SeasonFeature } from '@anime/types'

export const animeLandingCache = defineCache<AnimeLanding>({
  prefix: 'anime:landing',
  version: 'animeLanding',
  ttl: CacheTtl.Medium,
})

/** `value` is `null` for a season without a title that has a banner. */
export const animeSeasonFeatureCache = defineCache<{
  feature: SeasonFeature | null
}>({
  prefix: 'anime:landing:feature',
  version: 'animeLanding',
  ttl: CacheTtl.Medium,
})

export const animeStudioNameCache = defineCache<{ studio: string | null }>({
  prefix: 'anime:landing:studio',
  version: 'animeLanding',
  ttl: CacheTtl.Long,
})
