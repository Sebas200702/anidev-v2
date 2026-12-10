/**
 * Provider-list helpers shared by the music list and artist search filters.
 *
 * @module domains/music/mappers/music-filters/helpers
 */
import {
  MUSIC_STREAM_PROVIDERS,
  type MusicStreamProvider,
} from '@music/constants'

/**
 * Splits a raw `provider` param into trimmed, lowercased slugs.
 *
 * @param raw - `'spotify,apple'`, repeated params (`['amazon', 'apple']`) or
 *   an already-split list
 * @returns Non-blank slugs, in request order (may repeat or be unknown)
 */
export const splitProviderParam = (raw: string | string[]): string[] =>
  (Array.isArray(raw) ? raw : [raw])
    .flatMap((value) => value.split(','))
    .map((value) => value.trim().toLowerCase())
    .filter(Boolean)

/**
 * Normalizes a provider filter for repositories and cache keys.
 *
 * @param raw - Raw provider param (see {@link splitProviderParam})
 * @returns Known slugs, deduplicated, in {@link MUSIC_STREAM_PROVIDERS}
 *   order; `undefined` when none is left (no provider filter)
 *
 * @example
 * ```typescript
 * normalizeProviders('amazon, Spotify,spotify') // ['spotify', 'amazon']
 * ```
 */
export const normalizeProviders = (
  raw?: string | string[]
): MusicStreamProvider[] | undefined => {
  if (raw == null) return undefined
  const requested = new Set(splitProviderParam(raw))
  const providers = MUSIC_STREAM_PROVIDERS.filter((provider) =>
    requested.has(provider)
  )
  return providers.length ? providers : undefined
}
