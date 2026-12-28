/**
 * Pure helpers behind the AnimeCard poster meta line and rank badge.
 *
 * @module domains/anime/components/anime-card/meta
 */
import { ANIME_CARD_RANK_BADGE_MAX } from '@anime/constants'
import type { AnimeCard } from '@anime/types'

type MetaInput = Pick<AnimeCard, 'type' | 'year' | 'season'>

const capitalize = (value: string) =>
  value.charAt(0).toUpperCase() + value.slice(1)

/**
 * Builds `TV · Fall 2023`, skipping each part the record lacks (`Unknown`
 * type, year 0). The poster card shows no episode count; the list row does.
 *
 * @example
 * ```ts
 * getAnimeCardMeta({ type: 'TV', season: 'fall', year: 2023 })
 * // 'TV · Fall 2023'
 * ```
 */
export const getAnimeCardMeta = ({ type, year, season }: MetaInput): string => {
  const when = year
    ? [season ? capitalize(season) : '', String(year)].filter(Boolean).join(' ')
    : ''
  const parts = [type && type !== 'Unknown' ? type : '', when]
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
