/**
 * Showcase entry of the information card.
 *
 * @module shared/components/showcase/entries-info-card
 */
import { InfoCard } from '@components/info-card'
import type { ShowcaseEntry } from './types'

const groups = [
  {
    title: 'Audience',
    blocks: [
      {
        kind: 'figure',
        value: '1,561,383',
        caption: 'members have it on a list',
      },
      { kind: 'stats', stats: [{ label: 'Popularity', value: '#95' }] },
    ],
  },
  {
    title: 'Details',
    blocks: [{ kind: 'facts', facts: [{ label: 'Country', value: 'Japan' }] }],
  },
  {
    title: 'Made by',
    blocks: [
      {
        kind: 'cards',
        cards: [{ title: 'Madhouse', meta: 'Studio', href: '#' }],
      },
    ],
  },
  {
    title: 'Genres',
    blocks: [{ kind: 'words', words: [{ name: 'Drama', href: '#' }] }],
  },
]

/** The card beside the sections of a detail page. */
export const infoCardShowcaseEntries: readonly ShowcaseEntry[] = [
  {
    slug: 'info-card',
    title: 'InfoCard',
    owner: 'shared',
    summary:
      'Information card of the detail pages: audience, art rows, facts and links; sticky with its own scroll.',
    component: InfoCard,
    fixture: { label: 'Showcase information', groups },
    controls: [{ name: 'groups', label: 'Groups', kind: 'json' }],
    presets: [
      {
        label: 'little data',
        values: { groups: JSON.stringify(groups.slice(0, 1)) },
      },
    ],
    stageClass: 'max-w-sm',
  },
]
