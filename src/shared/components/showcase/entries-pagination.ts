/**
 * Showcase entry of the list pager.
 *
 * @module shared/components/showcase/entries-pagination
 */
import { Pagination } from '@components/pagination'
import type { ShowcaseEntry } from './types'

/** The one pager of every list that loads in parts. */
export const paginationShowcaseEntries: readonly ShowcaseEntry[] = [
  {
    slug: 'pagination',
    title: 'Pagination',
    owner: 'shared',
    summary:
      'Numbered page links; "Show more" and infinite scroll by preference.',
    component: Pagination,
    fixture: {
      feed: 'showcase',
      page: 2,
      pageCount: 7,
      total: 160,
      href: (page: number) => `?component=pagination&page=${page}`,
    },
    controls: [
      { name: 'page', label: 'Page', kind: 'number' },
      { name: 'pageCount', label: 'Pages', kind: 'number' },
      { name: 'total', label: 'Total', kind: 'number' },
    ],
    presets: [{ label: 'last page', values: { page: '7' } }],
  },
]
