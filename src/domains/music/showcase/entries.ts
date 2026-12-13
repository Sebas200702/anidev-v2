/**
 * Showcase entries of the music presentational components.
 *
 * @module domains/music/showcase/entries
 */
import type { ShowcaseEntry } from '@components/showcase'
import SongBreadcrumb from '../components/song-breadcrumb/song-breadcrumb.astro'
import SongTitleBlock from '../components/song-title-block/song-title-block.astro'

/** Every music component, in index order. */
export const musicShowcaseEntries: readonly ShowcaseEntry[] = [
  {
    slug: 'song-breadcrumb',
    title: 'SongBreadcrumb',
    owner: 'music',
    summary: 'Music › anime or artist › song trail above the player.',
    component: SongBreadcrumb,
    fixture: {
      contextLabel: 'Sousou no Frieren',
      contextHref: '/anime/52991',
      title: 'Yuusha',
    },
    controls: [
      { name: 'contextLabel', label: 'Anime or artist', kind: 'text' },
      { name: 'contextHref', label: 'Link', kind: 'text' },
      { name: 'title', label: 'Song', kind: 'text' },
    ],
    presets: [
      { label: 'no link', values: { contextHref: '' } },
      { label: 'no context', values: { contextLabel: '' } },
    ],
  },
  {
    slug: 'song-title-block',
    title: 'SongTitleBlock',
    owner: 'music',
    summary: 'Cover, eyebrow, title and artist under the docked player.',
    component: SongTitleBlock,
    fixture: {
      title: 'Yuusha',
      typeCode: 'OP',
      artist: 'YOASOBI',
      animeTitle: 'Sousou no Frieren',
      animeHref: '/anime/52991',
    },
    controls: [
      { name: 'title', label: 'Title', kind: 'text' },
      {
        name: 'typeCode',
        label: 'Type',
        kind: 'select',
        options: ['OP', 'ED', 'UNK'],
      },
      { name: 'artist', label: 'Artist', kind: 'text' },
      { name: 'animeTitle', label: 'Anime', kind: 'text' },
      { name: 'coverUrl', label: 'Cover URL', kind: 'text' },
    ],
    presets: [
      { label: 'ending', values: { typeCode: 'ED' } },
      { label: 'no artist', values: { artist: '' } },
    ],
  },
]
