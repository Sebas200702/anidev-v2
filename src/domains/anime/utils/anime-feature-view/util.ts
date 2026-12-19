/**
 * Copy shared by the home spotlight and banner.
 *
 * @module domains/anime/utils/anime-feature-view/util
 */
import type { AnimeFeature } from '@anime/types'
import { formatCompact } from '@search/utils/preview-facts'
import { SYNOPSIS_CREDIT_PATTERN } from './constants'
import type { AnimeFeatureView } from './types'

const capitalize = (value: string) =>
  value.charAt(0).toUpperCase() + value.slice(1)

const formatSeasonLabel = ({ season, year }: AnimeFeature) => {
  const name = season && season !== 'Unknown' ? capitalize(season) : ''
  return [name, year || ''].filter(Boolean).join(' ') || undefined
}

const formatLabel = ({ type, episodes }: AnimeFeature) =>
  type
    ? [type, episodes && `${episodes} eps`].filter(Boolean).join(' · ')
    : undefined

/**
 * Derives the printed facts of a featured anime.
 *
 * @param feature - Anime drawn for a home block
 *
 * @example
 * ```typescript
 * buildAnimeFeatureView(feature).seasonLabel // 'Spring 2013'
 * ```
 */
export const buildAnimeFeatureView = (
  feature: AnimeFeature
): AnimeFeatureView => ({
  seasonLabel: formatSeasonLabel(feature),
  formatLabel: formatLabel(feature),
  membersLabel: formatCompact(feature.members),
  synopsis: feature.description.replace(SYNOPSIS_CREDIT_PATTERN, '').trim(),
  genreLabel: feature.genres.map(({ name }) => name).join(' / '),
})
