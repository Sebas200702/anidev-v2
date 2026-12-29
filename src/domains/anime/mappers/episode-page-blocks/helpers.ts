/**
 * Helpers of the episode page blocks mapper.
 *
 * @module domains/anime/mappers/episode-page-blocks/helpers
 */
import type { CatalogDictionary } from '@shared/i18n/catalog/label'
import { localizeValueWith } from '@shared/i18n/format/value'
import type { Locale } from '@shared/i18n/locales'
import { clientText } from '@shared/i18n/translate/client'
import {
  formatSeasonYear,
  isKnownValue,
} from '@anime/components/anime-details/format'
import type { AnimeFullDetails } from '@anime/types'
import type { ItemNavCard } from '@player/components/item-context/types'
import type { MetaItem } from '@player/components/meta-list/types'
import { AIRED_DATE_FORMATS } from './constants'
import type { EpisodeNeighbour } from './types'

/** `2023-10-20` → `20 Oct 2023`; unparseable text is shown as it came. */
export const formatAiredDate = (
  aired: string | null,
  locale: Locale = 'en'
): string => {
  if (!aired) return ''
  const date = new Date(aired)
  return Number.isNaN(date.getTime())
    ? aired
    : AIRED_DATE_FORMATS[locale].format(date)
}

/** Score, rank, format, season and studios of the anime, known values only. */
export const buildAnimeMeta = (
  full: AnimeFullDetails | null,
  locale?: Locale,
  catalog: CatalogDictionary = {}
): MetaItem[] => {
  if (!full) return []
  const studio = full.producers
    .filter(({ role }) => role === 'studio')
    .map(({ name }) => name)
    .join(' · ')
  const format = [
    localizeValueWith(locale, full.type, catalog),
    isKnownValue(full.episodes)
      ? clientText('{count} eps', { count: full.episodes })
      : '',
  ]
    .filter((part) => part && isKnownValue(part))
    .join(' · ')
  const items: MetaItem[] = [
    {
      icon: 'star',
      label: isKnownValue(full.score) ? String(full.score) : '',
      tone: 'accent',
    },
    {
      icon: 'rank',
      label: isKnownValue(full.rank)
        ? clientText('Rank #{rank}', { rank: full.rank })
        : '',
    },
    { icon: 'tv', label: format },
    {
      icon: 'calendar',
      label: localizeValueWith(
        locale,
        formatSeasonYear(full.season ?? '', full.year ?? 0) ?? '',
        catalog
      ),
    },
    { icon: 'studio', label: studio },
  ]
  return items.filter(({ label }) => label !== '')
}

/** English title when it differs from the main one. */
export const pickAltTitle = (
  full: AnimeFullDetails | null
): string | undefined => {
  const english = full?.titles.find(({ type }) => type === 'english')?.title
  return english && english !== full?.title ? english : undefined
}

/** `E06`, or `E08 · Next` for the following episode. */
const episodeLabel = (number: number, isNext: boolean): string => {
  const code = `E${String(number).padStart(2, '0')}`
  return isNext ? `${code} · ${clientText('Next')}` : code
}

/** Navigation card of a neighbour episode. */
export const toEpisodeNavCard = (
  { number, title, imageUrl }: EpisodeNeighbour,
  hrefFor: (number: number) => string,
  isNext: boolean
): ItemNavCard => ({
  label: episodeLabel(number, isNext),
  title: title.trim() || clientText('Episode {number}', { number }),
  href: hrefFor(number),
  imageUrl: imageUrl || undefined,
})

/** `Watched 53%`, or empty without progress. */
export const formatWatched = (progress?: number): string =>
  progress && progress > 0
    ? clientText('Watched {percent}%', {
        percent: Math.round(progress * 100),
      })
    : ''
