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
import { IconTag, type TablerIcon } from '@tabler/icons-react'
import { slugify } from '@utils/string'
import { GENRE_ICONS } from './constants'
import type { InfoLink, InfoRow } from './types'

const MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
] as const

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
 * @returns The range, a single month when both ends match, `Mon YYYY – ?`
 * for an open end, or `undefined` without a valid start
 */
export const formatAiredRange = (
  from: string | null,
  to: string | null
): string | undefined => {
  const start = from ? formatMonthYear(from) : undefined
  if (!start) return undefined
  const end = to ? formatMonthYear(to) : undefined
  if (end === start) return start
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
 * Links every animation studio to its producer search.
 *
 * @param producers - Companies with their role
 * @returns Studios only, as `/search/anime/producer-{malId}` links
 */
export const getStudioLinks = (
  producers: AnimeFullDetails['producers']
): InfoLink[] =>
  producers
    .filter(({ role }) => role === 'studio')
    .map(({ name, malId }) => ({
      name,
      href: `/search/anime/producer-${malId}`,
    }))

/**
 * Links genres and themes to their genre search.
 *
 * @param full - Full DTO
 * @returns Genres then themes, as `/search/anime/genre-{slug}` links; a theme
 * that repeats a genre (same `malId`) appears once
 */
export const getGenreLinks = ({
  genres,
  themes,
}: Pick<AnimeFullDetails, 'genres' | 'themes'>): InfoLink[] => {
  const unique = new Map([...genres, ...themes].map((tag) => [tag.malId, tag]))
  return [...unique.values()].map(({ name, malId }) => ({
    name,
    href: `/search/anime/genre-${slugify(name)}`,
  }))
}

/**
 * Builds the information rows in display order.
 *
 * @param full - Full DTO
 * @returns Known rows only; `Studio` carries producer-search links
 */
export const buildInfoRows = (full: AnimeFullDetails): InfoRow[] => {
  const { type, status, airedFrom, airedTo, season, year, source, rating } =
    full
  const studios = getStudioLinks(full.producers)
  const rows: InfoRow[] = [
    { label: 'Type', value: type },
    { label: 'Episodes', value: formatEpisodes(full) },
    { label: 'Status', value: status },
    { label: 'Aired', value: formatAiredRange(airedFrom, airedTo) ?? '' },
    {
      label: 'Season',
      value: isKnownValue(season) ? (formatSeasonYear(season, year) ?? '') : '',
    },
    {
      label: 'Studio',
      value: studios.map(({ name }) => name).join(', '),
      links: studios,
    },
    { label: 'Source', value: source ?? '' },
    { label: 'Rating', value: rating },
  ]
  return rows.filter(({ value }) => isKnownValue(value))
}

/**
 * Glyph for a genre or theme chip.
 *
 * @param name - MAL genre or theme name
 * @returns Its icon from {@link GENRE_ICONS}, or a tag
 */
export const getGenreIcon = (name: string): TablerIcon =>
  GENRE_ICONS[name] ?? IconTag
