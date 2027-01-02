/**
 * @module shared/components/pagination/types
 */
export interface PaginationProps {
  /** Name shared with the `data-feed-list` containers. */
  feed: string
  /** Current 1-based page. */
  page: number
  pageCount: number
  /** Link of a page. */
  href: (page: number) => string
  /** Accessible name of the navigation. */
  label?: string
  /** Items of every page, for the "Showing" line. */
  total?: number
  pageSize?: number
}
