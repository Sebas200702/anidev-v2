/**
 * Text formatters of the manga page: counts, type, status and publication range.
 *
 * @module domains/manga/utils/manga-page/format
 */
import { formatAiredRange } from '@anime/components/anime-info-aside/helpers'
import type { MangaFullDetails } from '@manga/types'
import { getStatusLabel, normalizeStatus } from '@utils/status'
import { groupNumber } from '@shared/i18n/format/number'
import { type Locale } from '@shared/i18n/locales'

export const formatCount = (
  value: number | null | undefined,
  locale?: Locale
): string => (value && value > 0 ? groupNumber(locale, value) : '')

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
export const formatMangaStatus = (status: string): string => {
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
