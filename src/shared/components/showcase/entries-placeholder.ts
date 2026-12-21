/**
 * Showcase entry for the media placeholder plate.
 *
 * @module shared/components/showcase/entries-placeholder
 */
import { MediaPlaceholder } from '@components/media-placeholder'
import {
  MEDIA_PLACEHOLDER_KINDS,
  MEDIA_PLACEHOLDER_TIERS,
} from '@utils/media-placeholder'
import type { ShowcaseEntry } from './types'

/** The hatch plate shown where an entity has no image. */
export const placeholderShowcaseEntries: readonly ShowcaseEntry[] = [
  {
    slug: 'media-placeholder',
    title: 'MediaPlaceholder',
    owner: 'shared',
    summary:
      'Hatch plate with the entity glyph and the AniDev mark, shown where a ' +
      'card has no image. The same file /media serves and Picture shows while loading.',
    component: MediaPlaceholder,
    fixture: { kind: 'anime-poster', tier: 'card', class: 'block size-full' },
    controls: [
      {
        name: 'kind',
        label: 'Kind',
        kind: 'select',
        options: MEDIA_PLACEHOLDER_KINDS,
      },
      {
        name: 'tier',
        label: 'Tier',
        kind: 'select',
        options: MEDIA_PLACEHOLDER_TIERS,
      },
    ],
    presets: [
      { label: 'poster', values: { kind: 'anime-poster' } },
      { label: 'portrait', values: { kind: 'character-portrait' } },
      { label: 'manga', values: { kind: 'manga-cover' } },
    ],
    stageClass:
      'aspect-2/3 w-60 overflow-hidden rounded-lg border border-border',
  },
]
