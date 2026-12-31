/**
 * Pure builders of the manga page hero, information panel and tags.
 *
 * @module domains/manga/utils/manga-page/helpers
 * @remarks Unknown values (`0`, blanks, `Unknown`) are left out, never printed.
 */
import type { Locale } from '@shared/i18n/locales'
import { clientText } from '@shared/i18n/translate/client'
import type {
  EntityInfoRow,
  EntityStat,
  EntityTagItem,
} from '@components/entity-page'
import type { MangaFullDetails } from '@manga/types'
import { buildNamedEntityHref } from '@utils/entity-route'
import { slugify } from '@utils/string'
import { SERIALIZATION_ROLE } from './constants'
import {
  formatCount,
  formatMangaStatus,
  formatMangaType,
  formatPublished,
} from './format'
import { localizeNumber, groupNumber } from '@shared/i18n/format/number'

export { formatMangaType, formatPublished } from './format'

/** Kicker of the hero: `Manga · 1989 · Publishing`. */
export const buildMangaKicker = ({
  type,
  year,
  status,
}: Pick<MangaFullDetails, 'type' | 'year' | 'status'>): string =>
  [
    formatMangaType(type),
    year > 0 ? String(year) : '',
    formatMangaStatus(status),
  ]
    .filter(Boolean)
    .join(' · ')

/**
 * Score box of the hero.
 *
 * @returns The stat, or `undefined` for an unscored work
 */
export const buildMangaStat = (
  {
    score,
    scoredBy,
    popularityRank,
  }: Pick<MangaFullDetails, 'score' | 'scoredBy' | 'popularityRank'>,
  locale?: Locale
): EntityStat | undefined => {
  if (!score || score <= 0) return undefined
  const votes = scoredBy && scoredBy > 0 ? scoredBy : 0
  const note = [
    votes &&
      clientText('{count} votes', {
        count: groupNumber(locale, votes),
      }),
    popularityRank &&
      popularityRank > 0 &&
      clientText('Popularity #{rank}', { rank: popularityRank }),
  ]
    .filter(Boolean)
    .join(' · ')
  return {
    label: clientText('Score'),
    value: localizeNumber(locale, score.toFixed(2)),
    isScore: true,
    note: note || undefined,
  }
}

/** Taxonomy names as tiles linking to the manga search (`genre` or `demo`). */
export const buildMangaTags = (
  entries: { name: string }[],
  facet: 'genre' | 'demo'
): EntityTagItem[] =>
  entries.map(({ name }) => ({
    name,
    href: `/search/manga/${facet}-${slugify(name)}`,
  }))

const getSerialization = ({
  serialization,
  publishers,
}: Pick<MangaFullDetails, 'serialization' | 'publishers'>): EntityInfoRow => {
  const magazine = publishers.find(({ role }) => role === SERIALIZATION_ROLE)
  return {
    label: 'Serialization',
    value: magazine?.name || serialization || '',
    href: magazine?.name
      ? buildNamedEntityHref('magazine', magazine.producerId, magazine.name)
      : undefined,
  }
}

/**
 * Rows of the Information panel, in display order. Rows with no value are
 * dropped by `EntityInfo`.
 *
 * @param full - The extended payload
 */
export const buildMangaInfoRows = (
  full: MangaFullDetails,
  locale?: Locale
): EntityInfoRow[] => {
  const [demographic] = full.demographics
  return [
    { label: 'Type', value: formatMangaType(full.type) },
    { label: 'Status', value: formatMangaStatus(full.status) },
    { label: 'Published', value: formatPublished(full) },
    { label: 'Chapters', value: formatCount(full.chapters, locale) },
    { label: 'Volumes', value: formatCount(full.volumes, locale) },
    getSerialization(full),
    { label: 'Source', value: full.source ?? '' },
    {
      label: 'Demographic',
      value: full.demographics.map(({ name }) => name).join(', '),
      href:
        full.demographics.length === 1 && demographic
          ? `/search/manga/demo-${slugify(demographic.name)}`
          : undefined,
    },
    { label: 'Members', value: formatCount(full.members, locale) },
    { label: 'Favorites', value: formatCount(full.favorites, locale) },
  ]
}
