/**
 * Page window for the search pagination.
 *
 * @module domains/search/utils/search-links/pagination
 */

/** A page number or a collapsed run of pages. */
export type PaginationItem = number | 'gap'

/**
 * First page, last page and the current page ±1, with a `'gap'` where pages
 * are skipped (a gap of exactly one page is shown as that page instead).
 */
export const getPaginationItems = (
  page: number,
  pageCount: number
): PaginationItem[] => {
  const wanted = new Set(
    [1, page - 1, page, page + 1, pageCount].filter(
      (value) => value >= 1 && value <= pageCount
    )
  )
  const pages = [...wanted].sort((a, b) => a - b)
  const items: PaginationItem[] = []
  pages.forEach((value, index) => {
    const previous = pages[index - 1]
    if (previous !== undefined && value - previous === 2) {
      items.push(previous + 1)
    } else if (previous !== undefined && value - previous > 2) {
      items.push('gap')
    }
    items.push(value)
  })
  return items
}
