/**
 * Pure helpers for the detail-page information aside.
 *
 * @module domains/anime/components/anime-info-aside/helpers
 * @remarks
 * Rows whose value is unknown are omitted rather than printed as `Unknown`.
 */
import {
  formatSeasonYear,
  isKnownValue,
} from '@anime/components/anime-details/format'
import type { AnimeFullDetails } from '@anime/types'
import { buildNamedEntityHref } from '@utils/entity-route'
import {
  premierePrecision,
  unconfirmedPremiereLabel,
} from '@utils/premiere-date'
import { slugify } from '@utils/string'
import { MONTHS } from './constants'
import type { InfoLink, InfoRow } from './types'

const formatMonthYear = (iso: string): string | undefined => {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return undefined
  return `${MONTHS[date.getUTCMonth()]} ${date.getUTCFullYear()}`
}

/**
 * Formats an airing range as `Mon YYYY – Mon YYYY` (UTC, locale-free).
 *
 * @param from - ISO start, `null` when unknown
 * @param to - ISO end, `null` while airing or unknown
 * @param status - Airing status, to spot an unconfirmed premiere day
 * @returns The range, a single month when both ends match, `Mon YYYY – ?`
 * for an open end, or `undefined` without a valid start. An unconfirmed
 * start reads `Mon YYYY (day TBA)` or `YYYY (date TBA)`
 */
export const formatAiredRange = (
  from: string | null,
  to: string | null,
  status?: string
): string | undefined => {
  const start = from ? formatMonthYear(from) : undefined
  if (!start) return undefined
  const end = to ? formatMonthYear(to) : undefined
  // The detail payload has no broadcast day.
  const unconfirmed = unconfirmedPremiereLabel(
    from,
    premierePrecision({ airedFrom: from, status, broadcastDay: null })
  )
  if (end === start) return unconfirmed ?? start
  if (unconfirmed) return end ? `${unconfirmed} – ${end}` : unconfirmed
  return `${start} – ${end ?? '?'}`
}

const formatEpisodes = ({
  episodes,
  duration,
}: Pick<AnimeFullDetails, 'episodes' | 'duration'>) =>
  [
    isKnownValue(episodes) ? String(episodes) : undefined,
    isKnownValue(duration) ? duration : undefined,
  ]
    .filter(Boolean)
    .join(' · ')

/**
 * Links every animation studio to its studio page.
 *
 * @param producers - Companies with their role
 * @returns Studios only, as canonical `/studio/{malId}/{slug}` links
 */
export const getStudioLinks = (
  producers: AnimeFullDetails['producers']
): InfoLink[] =>
  producers
    .filter(({ role }) => role === 'studio')
    .map(({ name, malId }) => ({
      name,
      href: buildNamedEntityHref('studio', malId, name),
    }))

/**
 * Links taxonomy tags (genres, themes or demographics) to their search.
 *
 * @param tags - Tags with their MAL id
 * @param facet - Search facet the tag filters by: themes share the `genre`
 * facet, demographics use `demo`
 * @returns `/search/anime/{facet}-{slug}` links, repeated `malId`s once
 */
export const getTagLinks = (
  tags: AnimeFullDetails['genres'],
  facet: 'genre' | 'demo'
): InfoLink[] => {
  const unique = new Map(tags.map((tag) => [tag.malId, tag]))
  return [...unique.values()].map(({ name }) => ({
    name,
    href: `/search/anime/${facet}-${slugify(name)}`,
  }))
}

/**
 * Builds the information rows in display order.
 *
 * @param full - Full DTO
 * @param options - `sourceMangaHref`: page of the manga this anime adapts
 * @returns Known rows only; `Studio` carries studio-page links, `Source` the
 * manga page when `sourceMangaHref` is given
 */
export const buildInfoRows = (
  full: AnimeFullDetails,
  { sourceMangaHref }: { sourceMangaHref?: string } = {}
): InfoRow[] => {
  const { type, status, airedFrom, airedTo, season, year, source, rating } =
    full
  const studios = getStudioLinks(full.producers)
  const rows: InfoRow[] = [
    { label: 'Type', value: type },
    { label: 'Episodes', value: formatEpisodes(full) },
    { label: 'Status', value: status },
    {
      label: 'Aired',
      value: formatAiredRange(airedFrom, airedTo, status) ?? '',
    },
    {
      label: 'Season',
      value: isKnownValue(season) ? (formatSeasonYear(season, year) ?? '') : '',
    },
    {
      label: 'Studio',
      value: studios.map(({ name }) => name).join(', '),
      links: studios,
    },
    {
      label: 'Source',
      value: source ?? '',
      links:
        sourceMangaHref && source
          ? [{ name: source, href: sourceMangaHref }]
          : undefined,
    },
    { label: 'Rating', value: rating ?? '' },
  ]
  return rows.filter(({ value }) => isKnownValue(value))
}
