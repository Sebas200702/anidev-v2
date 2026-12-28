/**
 * Showcase entries for the media placeholder and initials plates.
 *
 * @module shared/components/showcase/entries-placeholder
 */
import { Initials } from '@components/initials'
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
  {
    slug: 'initials',
    title: 'Initials',
    owner: 'shared',
    summary: 'Initials plate of a person or group without a picture.',
    component: Initials,
    fixture: { name: 'Mercury, Freddie' },
    controls: [{ name: 'name', label: 'Name', kind: 'text' }],
    presets: [
      { label: 'group', values: { name: 'I★Chu' } },
      { label: 'japanese', values: { name: '水樹奈々' } },
    ],
    stageClass:
      'relative aspect-3/4 w-60 overflow-hidden rounded-lg border border-border',
  },
]
