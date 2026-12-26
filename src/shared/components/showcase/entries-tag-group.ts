/**
 * Showcase entry of the taxonomy tag group.
 *
 * @module shared/components/showcase/entries-tag-group
 */
import { TagGroup } from '@components/tag-group'
import type { ShowcaseEntry } from './types'

/** A titled taxonomy: genres, themes, languages. */
export const tagGroupShowcaseEntries: readonly ShowcaseEntry[] = [
  {
    slug: 'tag-group',
    title: 'TagGroup',
    owner: 'shared',
    summary: 'A titled taxonomy with its Japanese word, count and tiles.',
    component: TagGroup,
    fixture: {
      id: 'showcase-genres',
      title: 'Genres',
      kanji: 'ジャンル',
      tags: [{ name: 'Action' }, { name: 'Drama' }, { name: 'Fantasy' }],
    },
    controls: [
      { name: 'title', label: 'Title', kind: 'text' },
      { name: 'kanji', label: 'Japanese word', kind: 'text' },
      { name: 'tags', label: 'Tags', kind: 'json' },
    ],
    presets: [{ label: 'one tag', values: { tags: '[{"name":"Military"}]' } }],
    stageClass: 'max-w-xs',
  },
]
