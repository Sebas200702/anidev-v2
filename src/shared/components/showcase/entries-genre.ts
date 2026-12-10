/**
 * Showcase entry for the shared genre tag.
 *
 * @module shared/components/showcase/entries-genre
 */
import { GenreTag } from '@components/genre-tag'
import type { ShowcaseEntry } from './types'

/** The linked genre/theme tile with its glyph. */
export const genreShowcaseEntries: readonly ShowcaseEntry[] = [
  {
    slug: 'genre-tag',
    title: 'GenreTag',
    owner: 'shared',
    summary:
      'Linked genre or theme tile; the name picks the glyph and the default search link.',
    component: GenreTag,
    fixture: { name: 'Action' },
    controls: [
      { name: 'name', label: 'Genre or theme', kind: 'text' },
      {
        name: 'href',
        label: 'Link (defaults to the genre search)',
        kind: 'text',
      },
    ],
    presets: [
      { label: 'genre', values: { name: 'Action' } },
      { label: 'theme', values: { name: 'Time Travel' } },
      { label: 'unknown (tag glyph)', values: { name: 'Something Else' } },
    ],
    stageClass: 'max-w-xs',
  },
]
