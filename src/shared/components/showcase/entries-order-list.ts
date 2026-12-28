/**
 * Showcase entry for the order list.
 *
 * @module shared/components/showcase/entries-order-list
 */
import OrderList from '@components/order-list/order-list.astro'
import type { ShowcaseEntry } from './types'

const work = (title: string, year: string, season: string) => ({
  href: '#',
  title,
  imageUrl: '/placeholder.webp',
  year,
  season,
  type: 'TV',
  count: '12 EP',
  isCurrent: false,
})

/** The full watch and reading order of a franchise. */
export const orderListShowcaseEntries: readonly ShowcaseEntry[] = [
  {
    slug: 'order-list',
    title: 'OrderList',
    owner: 'shared',
    summary:
      'A franchise in order: year column, one row per main title and its ' +
      'side works under it.',
    component: OrderList,
    fixture: {
      nowLabel: 'Now viewing',
      entries: [
        {
          ...work('First season', '2017', 'Winter'),
          isCurrent: true,
          side: [
            {
              href: '#',
              title: 'Mini episodes',
              imageUrl: '/placeholder.webp',
              meta: 'Side story · ONA · 24 EP',
            },
          ],
        },
        work('Second season', '2017', 'Fall'),
        work('Third season', '2019', ''),
      ],
    },
    controls: [
      { name: 'nowLabel', label: 'Current tag', kind: 'text' },
      { name: 'entries', label: 'Entries (JSON)', kind: 'json' },
    ],
    stageClass: 'w-full',
  },
]
