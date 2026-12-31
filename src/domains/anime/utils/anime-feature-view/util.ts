/**
 * Copy shared by the home spotlight and banner.
 *
 * @module domains/anime/utils/anime-feature-view/util
 */
import type { AnimeFeature } from '@anime/types'
import { formatCompact } from '@search/utils/preview-facts'
import { catalogDictionary, catalogLabel } from '@shared/i18n/catalog'
import { localizeValue } from '@shared/i18n/format'
import type { Locale } from '@shared/i18n/locales'
import { translator } from '@shared/i18n/translate'
import { SYNOPSIS_CREDIT_PATTERN } from './constants'
import type { AnimeFeatureView } from './types'
import { localizeNumber } from '@shared/i18n/format/number'

const capitalize = (value: string) =>
  value.charAt(0).toUpperCase() + value.slice(1)

const formatSeasonLabel = ({ season, year }: AnimeFeature, locale?: Locale) => {
  const name = season && season !== 'Unknown' ? capitalize(season) : ''
  const label = [name, year || ''].filter(Boolean).join(' ')
  return label ? localizeValue(locale, label) : undefined
}

const formatLabel = ({ type, episodes }: AnimeFeature, locale?: Locale) =>
  type
    ? [
        localizeValue(locale, type),
        episodes && translator(locale)('{count} eps', { count: episodes }),
      ]
        .filter(Boolean)
        .join(' · ')
    : undefined

const localizeMembers = (members: number | null, locale?: Locale) => {
  const compact = formatCompact(members)
  return compact && localizeNumber(locale, compact)
}

/**
 * Derives the printed facts of a featured anime.
 *
 * @param feature - Anime drawn for a home block
 * @param locale - Language of the page; English when absent
 *
 * @example
 * ```typescript
 * buildAnimeFeatureView(feature).seasonLabel // 'Spring 2013'
 * ```
 */
export const buildAnimeFeatureView = (
  feature: AnimeFeature,
  locale?: Locale
): AnimeFeatureView => ({
  seasonLabel: formatSeasonLabel(feature, locale),
  formatLabel: formatLabel(feature, locale),
  membersLabel: localizeMembers(feature.members, locale),
  synopsis: feature.description.replace(SYNOPSIS_CREDIT_PATTERN, '').trim(),
  genreLabel: feature.genres
    .map(({ name }) => catalogLabel(catalogDictionary(locale), name ?? ''))
    .join(' / '),
})
