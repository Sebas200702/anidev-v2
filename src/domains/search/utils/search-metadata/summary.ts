/**
 * The mono summary line under the search page heading.
 *
 * @module domains/search/utils/search-metadata/summary
 */

export interface SearchSummaryInput {
  total: number
  page: number
  pageCount: number
  /** Applied filter chips; only their facet names are read. */
  chips: readonly { facet: string }[]
  /** Catalogs searched (All page only). */
  catalogs?: number
}

const joinWords = (words: readonly string[]): string =>
  words.length < 2
    ? words.join('')
    : `${words.slice(0, -1).join(', ')} and ${words.at(-1)}`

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
}: SearchSummaryInput): string => {
  if (total === 0) return 'No results'
  const parts = [`${total.toLocaleString('en-US')} results`]
  if (catalogs) parts.push(`${catalogs} catalogs`, 'best match first')
  const facets = [...new Set(chips.map(({ facet }) => facet.toLowerCase()))]
  if (facets.length) parts.push(`filtered by ${joinWords(facets)}`)
  if (page > 1) parts.push(`page ${page} of ${pageCount}`)
  return parts.join(' · ')
}
