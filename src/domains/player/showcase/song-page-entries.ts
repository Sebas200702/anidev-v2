/**
 * Showcase entries of the song page blocks, part of the player page entries.
 *
 * @module domains/player/showcase/song-page-entries
 * @remarks Fixture data only.
 */
import SongSections from '@music/components/song-page/song-sections.astro'
import SongStores from '@music/components/song-page/song-stores.astro'
import type { ShowcaseEntry } from '@components/showcase'
import { jsonControl, textControl } from './controls'

/** The blocks under the player on a song page. */
export const songPageShowcaseEntries: readonly ShowcaseEntry[] = [
  {
    slug: 'song-sections',
    title: 'SongSections',
    owner: 'player',
    summary:
      'What a song page shows under the player: the song, the themes path and the artist.',
    component: SongSections,
    fixture: {
      title: 'again',
      streams: [{ provider: 'spotify', url: 'https://open.spotify.com/' }],
      blocks: {
        context: {
          kind: 'song',
          aspect: 'square',
          code: 'OP 1',
          title: 'again',
          meta: [{ icon: 'artist', label: 'Yui' }],
          description: null,
          nav: {},
        },
        entity: {
          kind: 'artist',
          title: 'Yui',
          href: '/search/music',
          meta: [{ icon: 'music', label: '5 songs' }],
          synopsis: 'Singer-songwriter born in Fukuoka.',
        },
        artistRows: [],
      },
    },
    controls: [
      textControl('title', 'Title'),
      jsonControl('blocks', 'Blocks (JSON)'),
      jsonControl('streams', 'Streams (JSON)'),
    ],
    stageClass: 'max-w-5xl mt-0!',
  },
  {
    slug: 'song-stores',
    title: 'SongStores',
    owner: 'player',
    summary: "A song's store links as buttons under its facts.",
    component: SongStores,
    fixture: {
      title: 'again',
      streams: [
        { provider: 'spotify', url: 'https://open.spotify.com/' },
        { provider: 'apple', url: 'https://music.apple.com/' },
        { provider: 'amazon', url: 'https://music.amazon.com/' },
      ],
    },
    controls: [
      textControl('title', 'Title'),
      jsonControl('streams', 'Streams (JSON)'),
    ],
    stageClass: 'max-w-xl',
  },
]
