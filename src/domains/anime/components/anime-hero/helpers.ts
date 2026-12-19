/**
 * Pure helpers for the detail-page hero.
 *
 * @module domains/anime/components/anime-hero/helpers
 */
import {
  formatSeasonYear,
  isKnownValue,
} from '@anime/components/anime-details/format'
import type { AnimeDetails, AnimeFullDetails, AnimeTitle } from '@anime/types'

const pickTitleVariant = (
  titles: AnimeTitle[],
  type: AnimeTitle['type']
): string | undefined =>
  titles.find((variant) => variant.type === type && variant.title.trim() !== '')
    ?.title

/**
 * Picks the English title variant.
 *
 * @param titles - Title variants from the full DTO
 * @returns The non-blank `english` title, or `undefined`
 */
export const pickEnglishTitle = (titles: AnimeTitle[]): string | undefined =>
  pickTitleVariant(titles, 'english')

/**
 * Picks the Japanese title variant.
 *
 * @param titles - Title variants from the full DTO
 * @returns The non-blank `japanese` title, or `undefined`
 */
export const pickJapaneseTitle = (titles: AnimeTitle[]): string | undefined =>
  pickTitleVariant(titles, 'japanese')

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
 * @param score - MAL score, `null` (or `0`) when unscored
 * @returns Two-decimal score, or `undefined` to hide the box
 */
export const formatScore = (score: number | null): string | undefined =>
  score != null && score > 0 ? score.toFixed(2) : undefined

/**
 * URL the hero's "Watch Now" opens: the first episode's player page.
 *
 * @example
 * ```typescript
 * buildWatchHref({ malId: 1 })
 * // → '/anime/1/episode/1'
 * ```
 */
export const buildWatchHref = ({
  malId,
}: Pick<AnimeDetails, 'malId'>): string => `/anime/${malId}/episode/1`
