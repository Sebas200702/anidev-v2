/**
 * Pure builders of the manga page hero, information panel and tags.
 *
 * @module domains/manga/utils/manga-page/helpers
 * @remarks Unknown values (`0`, blanks, `Unknown`) are left out, never printed.
 */
import { formatAiredRange } from '@anime/components/anime-info-aside/helpers'
import type {
  EntityInfoRow,
  EntityStat,
  EntityTagItem,
} from '@components/entity-page'
import type { MangaFullDetails } from '@manga/types'
import { buildNamedEntityHref } from '@utils/entity-route'
import { getStatusLabel, normalizeStatus } from '@utils/status'
import { slugify } from '@utils/string'
import { SERIALIZATION_ROLE } from './constants'

const formatCount = (value: number | null | undefined): string =>
  value && value > 0 ? value.toLocaleString('en-US') : ''

/**
 * Sentence-case label of a work type (`light_novel` becomes `Light novel`).
 *
 * @param type - `manga.type`
 */
export const formatMangaType = (type: string): string => {
  const text = type.replaceAll('_', ' ').trim()
  return text ? text.charAt(0).toUpperCase() + text.slice(1) : ''
}

/** Sentence-case label of the publication status; empty when unknown. */
const formatMangaStatus = (status: string): string => {
  const known = normalizeStatus(status)
  return known ? getStatusLabel(known) : ''
}

/**
 * Publication window as `Aug 1989 – present`.
 *
 * @param full - Work with its dates and status
 * @returns The range; `Aug 1989` for a finished work with no known end
 */
export const formatPublished = ({
  publishedFrom,
  publishedTo,
  status,
}: Pick<
  MangaFullDetails,
  'publishedFrom' | 'publishedTo' | 'status'
>): string => {
  const range = formatAiredRange(publishedFrom, publishedTo)
  if (!range?.endsWith(' – ?')) return range ?? ''
  const isOngoing = normalizeStatus(status) === 'publishing'
  return isOngoing ? range.replace('?', 'present') : range.slice(0, -4)
}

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
export const buildMangaStat = ({
  score,
  scoredBy,
  popularityRank,
}: Pick<MangaFullDetails, 'score' | 'scoredBy' | 'popularityRank'>):
  | EntityStat
  | undefined => {
  if (!score || score <= 0) return undefined
  const votes = formatCount(scoredBy)
  const note = [
    votes && `${votes} votes`,
    popularityRank && popularityRank > 0 && `Popularity #${popularityRank}`,
  ]
    .filter(Boolean)
    .join(' · ')
  return {
    label: 'Score',
    value: score.toFixed(2),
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
export const buildMangaInfoRows = (full: MangaFullDetails): EntityInfoRow[] => {
  const [demographic] = full.demographics
  return [
    { label: 'Type', value: formatMangaType(full.type) },
    { label: 'Status', value: formatMangaStatus(full.status) },
    { label: 'Published', value: formatPublished(full) },
    { label: 'Chapters', value: formatCount(full.chapters) },
    { label: 'Volumes', value: formatCount(full.volumes) },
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
    { label: 'Members', value: formatCount(full.members) },
    { label: 'Favorites', value: formatCount(full.favorites) },
  ]
}
