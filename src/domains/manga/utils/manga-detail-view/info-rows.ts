/**
 * Information rows of the manga detail aside.
 *
 * @module domains/manga/utils/manga-detail-view/info-rows
 * @remarks
 * Mirrors the mockup card (FIG. 01): type, chapters with volumes, status,
 * published range, serialization, authors and audience. Unknown values are
 * left out and the API's lowercase type/status read as sentences.
 */
import type { InfoLink, InfoRow } from '@anime/components/anime-info-aside'
import type { MangaFullDetails } from '@manga/types'
import { MANGA_MAGAZINE_ROLE } from '@manga/constants'
import { buildMagazineHref } from '@search/utils/entity-href'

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
const AUTHOR_ROLE = /story|art/i
const MAX_AUTHORS = 3

const capitalize = (text: string): string =>
  text === '' ? text : `${text[0]?.toUpperCase()}${text.slice(1)}`

const formatMonth = (iso: string | null): string => {
  const date = iso ? new Date(iso) : undefined
  if (!date || Number.isNaN(date.getTime())) return ''
  return `${MONTHS[date.getUTCMonth()]} ${date.getUTCFullYear()}`
}

const formatPublished = ({
  publishedFrom,
  publishedTo,
  status,
}: MangaFullDetails): string => {
  const from = formatMonth(publishedFrom)
  if (from === '') return ''
  const to = formatMonth(publishedTo)
  if (to !== '') return `${from} – ${to}`
  return status.toLowerCase() === 'publishing' ? `${from} – Present` : from
}

const formatAuthors = (staff: MangaFullDetails['staff']): string => {
  const credits = staff
    .filter(({ role }) => AUTHOR_ROLE.test(role ?? ''))
    .map(({ name, role }) => `${name} (${role})`)
  return [...new Set(credits)].slice(0, MAX_AUTHORS).join(', ')
}

/** Serialization magazines of the work, linked to their manga catalog view. */
export const getMagazineLinks = (
  publishers: MangaFullDetails['publishers']
): InfoLink[] =>
  publishers
    .filter(({ role, name }) => role === MANGA_MAGAZINE_ROLE && name)
    .map(({ producerId, name }) => ({
      name,
      href: buildMagazineHref(producerId),
    }))

/** Information rows in display order; unknown values are left out. */
export const buildMangaInfoRows = (manga: MangaFullDetails): InfoRow[] => {
  const magazines = getMagazineLinks(manga.publishers)
  const volumes = manga.volumes ? `${manga.volumes} volumes` : ''
  const chapters = manga.chapters ? String(manga.chapters) : ''
  const rows: InfoRow[] = [
    { label: 'Type', value: capitalize(manga.type) },
    manga.chapters
      ? {
          label: 'Chapters',
          value: [chapters, volumes].filter(Boolean).join(' · '),
        }
      : { label: 'Volumes', value: manga.volumes ? String(manga.volumes) : '' },
    { label: 'Status', value: capitalize(manga.status) },
    { label: 'Published', value: formatPublished(manga) },
    {
      label: 'Serialization',
      value: magazines.length
        ? magazines.map(({ name }) => name).join(', ')
        : (manga.serialization ?? ''),
      links: magazines.length ? magazines : undefined,
    },
    { label: 'Authors', value: formatAuthors(manga.staff) },
    {
      label: 'Audience',
      value: manga.demographics.map(({ name }) => name).join(', '),
    },
  ]
  return rows.filter(({ value }) => value !== '')
}
