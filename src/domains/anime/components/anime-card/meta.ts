/**
 * Pure helpers behind the AnimeCard poster meta line and rank badge.
 *
 * @module domains/anime/components/anime-card/meta
 */
import { ANIME_CARD_RANK_BADGE_MAX } from '@anime/constants'
import type { AnimeCard } from '@anime/types'

type MetaInput = Pick<AnimeCard, 'type' | 'year' | 'season' | 'episodes'>

const capitalize = (value: string) =>
  value.charAt(0).toUpperCase() + value.slice(1)

/**
 * Builds `TV · Fall 2023 · 28 EP`, skipping each part the record lacks
 * (`Unknown` type, year 0, no episode count).
 *
 * @example
 * ```ts
 * getAnimeCardMeta({ type: 'TV', season: 'fall', year: 2023, episodes: 28 })
 * // 'TV · Fall 2023 · 28 EP'
 * ```
 */
export const getAnimeCardMeta = ({
  type,
  year,
  season,
  episodes,
}: MetaInput): string => {
  const when = year
    ? [season ? capitalize(season) : '', String(year)].filter(Boolean).join(' ')
    : ''
  const parts = [
    type && type !== 'Unknown' ? type : '',
    when,
    episodes ? `${episodes} EP` : '',
  ]
  return parts.filter(Boolean).join(' · ')
}

/**
 * `#N` for a rank within {@link ANIME_CARD_RANK_BADGE_MAX}, otherwise
 * `undefined` (no badge).
 */
export const getAnimeCardRankLabel = (
  rank: number | null | undefined
): string | undefined =>
  rank != null && rank > 0 && rank <= ANIME_CARD_RANK_BADGE_MAX
    ? `#${rank}`
    : undefined
