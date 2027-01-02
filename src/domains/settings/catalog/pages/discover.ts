/**
 * Page of the cards and the search.
 *
 * @module domains/settings/catalog/pages/discover
 * @remarks
 * Every choice stays in the browser and marks `<html>`, so the pages the edge
 * cache serves are the same for everybody. `site.search.view` keeps its old
 * key and drives every list; `default` marks nothing.
 */
import {
  IconArrowsDown,
  IconArrowsSort,
  IconCircleDot,
  IconLayoutGrid,
  IconLayoutList,
  IconListDetails,
  IconListNumbers,
  IconStar,
  IconTrophy,
  IconZoomScan,
} from '@tabler/icons-react'
import { list, option, segments, select } from '@settings/catalog/build'
import type { SettingsPage } from '@settings/catalog/types'

export const discoverPage: SettingsPage = {
  slug: 'cards-and-search',
  title: 'Cards and search',
  description: 'How titles are drawn on cards and how results are laid out.',
  preview: 'cards',
  blocks: [
    {
      title: 'Cards',
      settings: [
        {
          path: 'site.cards.size',
          label: 'Size',
          icon: IconZoomScan,
          control: segments(
            option('small', 'Small'),
            option('medium', 'Medium'),
            option('large', 'Large')
          ),
          fallback: 'medium',
        },
        {
          path: 'site.cards.show',
          label: 'They show',
          icon: IconListDetails,
          control: list(
            option('score', 'Score', IconStar),
            option('meta', 'Format and season', IconListDetails),
            option('status', 'Status', IconCircleDot),
            option('rank', 'Rank badge', IconTrophy)
          ),
          fallback: ['score', 'meta', 'status', 'rank'],
        },
        {
          path: 'site.search.view',
          label: 'Show lists as',
          hint: 'Default keeps the layout of each list. The switch on a list changes this too.',
          icon: IconLayoutGrid,
          control: segments(
            option('default', 'Default'),
            option('grid', 'Grid', IconLayoutGrid),
            option('list', 'List', IconLayoutList)
          ),
          fallback: 'default',
        },
        {
          path: 'site.lists.loading',
          label: 'Long lists load with',
          icon: IconArrowsDown,
          control: segments(
            option('pages', 'Pages'),
            option('more', 'Show more'),
            option('scroll', 'Infinite scroll')
          ),
          fallback: 'pages',
        },
        {
          path: 'site.lists.size',
          label: 'Items per page',
          icon: IconListNumbers,
          control: segments(
            option('12', '12'),
            option('24', '24'),
            option('48', '48')
          ),
          fallback: '24',
        },
      ],
    },
    {
      title: 'Search',
      settings: [
        {
          path: 'site.search.sort',
          label: 'Start with',
          hint: 'The order of a search without words, such as a genre. Pick another order on the page to leave it.',
          icon: IconArrowsSort,
          control: select(
            option('default', 'Default'),
            option('score', 'Highest score'),
            option('popularity', 'Most popular'),
            option('year', 'Newest'),
            option('title', 'Title A–Z')
          ),
          fallback: 'default',
        },
      ],
    },
  ],
}
