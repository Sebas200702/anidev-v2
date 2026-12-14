/**
 * Showcase entries of the player page blocks.
 *
 * @module domains/player/showcase/page-entries
 * @remarks The blocks under the player on the episode, song and chapter pages:
 * the item context and the parent entity card. Fixture data only;
 * the pages feed them from their domain services.
 */
import ItemContext from '@player/components/ItemContext/ItemContext.astro'
import ParentEntityCard from '@player/components/ParentEntityCard/ParentEntityCard.astro'
import type { ShowcaseEntry } from '@components/showcase'
import { itemContextFixture, parentEntityFixture } from '../fixtures'

/** Item context and parent entity blocks. */
export const pageShowcaseEntries: readonly ShowcaseEntry[] = [
  {
    slug: 'item-context',
    title: 'ItemContext',
    owner: 'player',
    summary:
      'The "this episode / song / chapter" block under the player: artwork by aspect, kicker, title, icon meta row and a two-line description.',
    component: ItemContext,
    fixture: itemContextFixture,
    controls: [
      {
        name: 'kind',
        label: 'Kind',
        kind: 'select',
        options: ['episode', 'song', 'chapter'],
      },
      {
        name: 'aspect',
        label: 'Artwork',
        kind: 'select',
        options: ['video', 'square', 'page'],
      },
      { name: 'kicker', label: 'Kicker', kind: 'text' },
      { name: 'title', label: 'Title', kind: 'text' },
      { name: 'imageUrl', label: 'Image URL', kind: 'text' },
      { name: 'artworkBadge', label: 'Artwork badge', kind: 'text' },
      { name: 'progress', label: 'Watched (0-1)', kind: 'number' },
      { name: 'meta', label: 'Meta (JSON)', kind: 'json' },
      { name: 'description', label: 'Description', kind: 'text' },
    ],
    presets: [
      {
        label: 'song, no description',
        values: {
          kind: 'song',
          aspect: 'square',
          kicker: 'This song · Opening',
          title: 'Idol',
          progress: '',
          description: '',
        },
      },
      {
        label: 'chapter',
        values: {
          kind: 'chapter',
          aspect: 'page',
          kicker: 'This chapter · 118',
          title: 'Chapter 118',
          progress: '',
          description: '',
        },
      },
    ],
    stageClass: 'max-w-4xl mt-0!',
  },
  {
    slug: 'parent-entity-card',
    title: 'ParentEntityCard',
    owner: 'player',
    summary:
      'The anime, manga or artist an item belongs to: one compact row from sm, a roomier card with a meta grid, genre chips and a full-width button on phones.',
    component: ParentEntityCard,
    fixture: parentEntityFixture,
    controls: [
      {
        name: 'kind',
        label: 'Kind',
        kind: 'select',
        options: ['anime', 'manga', 'artist'],
      },
      { name: 'title', label: 'Title', kind: 'text' },
      { name: 'altTitle', label: 'Alternate title', kind: 'text' },
      { name: 'href', label: 'Link', kind: 'text' },
      { name: 'imageUrl', label: 'Image URL', kind: 'text' },
      { name: 'meta', label: 'Meta (JSON)', kind: 'json' },
      { name: 'genres', label: 'Genres (JSON)', kind: 'json' },
      { name: 'synopsis', label: 'Synopsis', kind: 'text' },
      { name: 'thumbs', label: 'Thumbnails (JSON)', kind: 'json' },
    ],
    presets: [
      {
        label: 'artist',
        values: {
          kind: 'artist',
          title: 'YOASOBI',
          altTitle: 'Duo · Ayase and Ikura',
          href: '/artist/5088',
          genres: '[]',
        },
      },
      { label: 'no synopsis', values: { synopsis: '' } },
    ],
    stageClass: 'max-w-4xl mt-0!',
  },
]
