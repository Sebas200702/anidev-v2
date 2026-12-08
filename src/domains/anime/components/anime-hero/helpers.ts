/**
 * Pure helpers for the detail-page hero.
 *
 * @module domains/anime/components/anime-hero/helpers
 */
import {
  formatSeasonYear,
  isKnownValue,
} from '@anime/components/anime-details/format'
import type {
  AnimeDetails,
  AnimeFullDetails,
  AnimeMediaItem,
  AnimeTitle,
} from '@anime/types'

/**
 * Picks the Japanese title variant.
 *
 * @param titles - Title variants from the full DTO
 * @returns The non-blank `japanese` title, or `undefined`
 */
export const pickJapaneseTitle = (titles: AnimeTitle[]): string | undefined =>
  titles.find(({ type, title }) => type === 'japanese' && title.trim() !== '')
    ?.title

/**
 * Builds the hero kicker parts: type, season + year, status.
 *
 * @param full - Full DTO
 * @returns Known parts only, ready to join with ` · `
 *
 * @example
 * ```typescript
 * buildHeroMeta(full) // ['TV', 'Spring 1998', 'Finished Airing']
 * ```
 */
export const buildHeroMeta = ({
  type,
  season,
  year,
  status,
}: Pick<AnimeFullDetails, 'type' | 'season' | 'year' | 'status'>): string[] =>
  [
    isKnownValue(type) ? type : undefined,
    formatSeasonYear(season, year),
    isKnownValue(status) ? status : undefined,
  ].filter((part): part is string => part !== undefined)

/**
 * Formats the score for the hero score box.
 *
 * @param score - MAL score, `0` when unscored
 * @returns Two-decimal score, or `undefined` to hide the box
 */
export const formatScore = (score: number): string | undefined =>
  score > 0 ? score.toFixed(2) : undefined

/**
 * URL of the future player page for an anime.
 *
 * @remarks
 * The watch route ships in a later phase; until then the link resolves to the
 * detail route's 404 for unknown tabs.
 *
 * @example
 * ```typescript
 * buildWatchHref({ malId: 1, slug: 'cowboy-bebop' })
 * // → '/anime/1/cowboy-bebop/watch'
 * ```
 */
export const buildWatchHref = ({
  malId,
  slug,
}: Pick<AnimeDetails, 'malId' | 'slug'>): string =>
  `/anime/${malId}/${slug}/watch`

/**
 * Picks the transparent title logo the hero shows in place of a display
 * title.
 *
 * @param media - The anime's media gallery, or `null` when it failed to load
 * @returns The proxy URL of the first `clearlogo`, or `undefined` (the hero
 * then renders the title as its display heading)
 */
export const pickHeroLogoUrl = (
  media: AnimeMediaItem[] | null | undefined
): string | undefined =>
  media?.find(({ mediaType }) => mediaType.toLowerCase() === 'clearlogo')?.url
