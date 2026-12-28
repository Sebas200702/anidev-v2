/**
 * Showcase entries of the player page blocks.
 *
 * @module domains/player/showcase/page-entries
 * @remarks The blocks under the player on the episode, song and chapter pages:
 * the item context and the parent entity card. Fixture data only;
 * the pages feed them from their domain services.
 */
import MetaList from '@player/components/meta-list/meta-list.astro'
import ItemContext from '@player/components/item-context/item-context.astro'
import ParentEntityCard from '@player/components/parent-entity-card/parent-entity-card.astro'
import type { ShowcaseEntry } from '@components/showcase'
import { itemContextFixture, parentEntityFixture } from '@player/fixtures'
import {
  textControl,
  numberControl,
  jsonControl,
  selectControl,
} from './controls'
import { songPageShowcaseEntries } from './song-page-entries'

/** Item context and parent entity blocks. */
export const pageShowcaseEntries: readonly ShowcaseEntry[] = [
  {
    slug: 'item-context',
    title: 'ItemContext',
    owner: 'player',
    summary:
      'The "this episode / song / chapter" block under the player: artwork by aspect, section header, title, icon meta row and a two-line description.',
    component: ItemContext,
    fixture: itemContextFixture,
    controls: [
      selectControl('kind', 'Kind', ['episode', 'song', 'chapter']),
      selectControl('aspect', 'Artwork', ['video', 'square', 'page']),
      textControl('code', 'Item code'),
      textControl('title', 'Title'),
      textControl('imageUrl', 'Image URL'),
      textControl('artworkBadge', 'Artwork badge'),
      numberControl('progress', 'Watched (0-1)'),
      jsonControl('meta', 'Meta (JSON)'),
      textControl('description', 'Description'),
    ],
    presets: [
      {
        label: 'song, no description',
        values: {
          kind: 'song',
          aspect: 'square',
          code: 'OP 2',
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
          code: 'Ch. 118',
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
      'The anime, manga or artist an item belongs to, without a box: large art (a book for a manga), one line of facts, the synopsis and a button.',
    component: ParentEntityCard,
    fixture: parentEntityFixture,
    controls: [
      selectControl('kind', 'Kind', ['anime', 'manga', 'artist']),
      selectControl('layout', 'Layout', ['row', 'aside']),
      textControl('title', 'Title'),
      textControl('altTitle', 'Alternate title'),
      textControl('href', 'Link'),
      textControl('imageUrl', 'Image URL'),
      jsonControl('meta', 'Meta (JSON)'),
      jsonControl('genres', 'Genres (JSON)'),
      textControl('synopsis', 'Synopsis'),
      jsonControl('thumbs', 'Thumbnails (JSON)'),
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
  ...songPageShowcaseEntries,
  {
    slug: 'meta-list',
    title: 'MetaList',
    owner: 'player',
    summary:
      'Icon and label pairs of the player page blocks, in a row or a stack.',
    component: MetaList,
    fixture: {
      items: [
        { icon: 'star', label: '8.75', tone: 'accent' },
        { icon: 'calendar', label: '1998' },
        { icon: 'clock', label: '24 min' },
      ],
    },
    controls: [
      selectControl('layout', 'Layout', ['row', 'stack']),
      jsonControl('items', 'Items (JSON)'),
    ],
    presets: [
      { label: 'stack', values: { layout: 'stack' } },
      {
        label: 'paused',
        values: {
          items: '[{"icon":"paused","label":"On hiatus","tone":"warning"}]',
        },
      },
    ],
    stageClass: 'max-w-xl',
  },
]
