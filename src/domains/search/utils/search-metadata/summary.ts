/**
 * The mono summary line under the search page heading.
 *
 * @module domains/search/utils/search-metadata/summary
 */

import type { Locale } from '@shared/i18n/locales'
import { translator } from '@shared/i18n/translate'
import { groupNumber } from '@shared/i18n/format/number'

export interface SearchSummaryInput {
  total: number
  page: number
  pageCount: number
  /** Applied filter chips; only their facet names are read. */
  chips: readonly { facet: string }[]
  /** Catalogs searched (All page only). */
  catalogs?: number
  locale?: Locale
}

const joinWords = (words: readonly string[], and: string): string =>
  words.length < 2
    ? words.join('')
    : `${words.slice(0, -1).join(', ')} ${and} ${words.at(-1)}`

/**
 * `12 results · filtered by studio, format and score`, `page 3 of 100`
 * after the first page, or the catalogs count on the All page.
 */
export const buildSearchSummary = ({
  total,
  page,
  pageCount,
  chips,
  catalogs,
  locale,
}: SearchSummaryInput): string => {
  const t = translator(locale)
  if (total === 0) return t('No results')
  const parts = [t('{count} results', { count: groupNumber(locale, total) })]
  if (catalogs)
    parts.push(
      t('{count} catalogs', { count: catalogs }),
      t('best match first')
    )
  const facets = [...new Set(chips.map(({ facet }) => facet.toLowerCase()))]
  if (facets.length)
    parts.push(
      t('filtered by {facets}', { facets: joinWords(facets, t('and')) })
    )
  if (page > 1) parts.push(t('page {page} of {pageCount}', { page, pageCount }))
  return parts.join(' · ')
}
