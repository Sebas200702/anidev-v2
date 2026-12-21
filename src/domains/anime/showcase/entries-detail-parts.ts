/**
 * Showcase entries for the small parts of the anime detail page.
 *
 * @module domains/anime/showcase/entries-detail-parts
 * @remarks Fixture-only: the detail page route hands each part its data.
 */
import { AnimeEpisodes } from '@anime/components/anime-episodes'
import { AnimeTrailer } from '@anime/components/anime-trailer'
import { DetailSection } from '@anime/components/detail-section'
import { PersonAvatar } from '@anime/components/person-avatar'
import { ThemeCardPlay } from '@anime/components/theme-player'
import { animeEpisodesFixture } from '@anime/fixtures'
import type { ShowcaseEntry } from '@components/showcase'
import { trailerItemFixture } from '@player/fixtures'

/** Episodes, trailer, section wrapper, portrait and theme play button. */
export const detailPartEntries: readonly ShowcaseEntry[] = [
  {
    slug: 'anime-episodes',
    title: 'AnimeEpisodes',
    owner: 'anime',
    summary: 'Episode list of the detail page, with a link to the rest.',
    component: AnimeEpisodes,
    fixture: {
      malId: 1,
      animeTitle: 'Cowboy Bebop',
      episodes: animeEpisodesFixture.list,
      total: animeEpisodesFixture.total,
    },
    controls: [
      { name: 'animeTitle', label: 'Anime title', kind: 'text' },
      { name: 'total', label: 'Total episodes', kind: 'number' },
    ],
    presets: [
      { label: 'all listed', values: { total: '3' } },
      { label: 'many more', values: { total: '120' } },
    ],
    stageClass: 'max-w-3xl',
  },
  {
    slug: 'anime-trailer',
    title: 'AnimeTrailer',
    owner: 'anime',
    summary:
      'Trailer section: a docked player on the banner; nothing reaches YouTube before play.',
    component: AnimeTrailer,
    fixture: { item: trailerItemFixture },
    controls: [
      { name: 'item.title', label: 'Title', kind: 'text' },
      { name: 'item.subtitle', label: 'Subtitle', kind: 'text' },
      { name: 'item.artworkUrl', label: 'Banner URL', kind: 'text' },
    ],
    stageClass: 'max-w-5xl',
  },
  {
    slug: 'detail-section',
    title: 'DetailSection',
    owner: 'anime',
    summary:
      'Titled section wrapper of the detail tabs, with an optional link.',
    component: DetailSection,
    fixture: {
      id: 'demo',
      title: 'Characters',
      viewAllHref: '#',
      viewAllLabel: 'View all',
    },
    controls: [
      { name: 'title', label: 'Title', kind: 'text' },
      { name: 'viewAllHref', label: 'View all link', kind: 'text' },
      { name: 'viewAllLabel', label: 'View all label', kind: 'text' },
    ],
    presets: [{ label: 'no link', values: { viewAllHref: '' } }],
    stageClass: 'max-w-3xl',
  },
  {
    slug: 'person-avatar',
    title: 'PersonAvatar',
    owner: 'anime',
    summary:
      'Round portrait of a cast or staff member; a glyph when there is no image.',
    component: PersonAvatar,
    fixture: { imageUrl: '/placeholder.webp' },
    controls: [{ name: 'imageUrl', label: 'Image URL', kind: 'text' }],
    presets: [{ label: 'no image', values: { imageUrl: '' } }],
    stageClass: 'size-16',
  },
  {
    slug: 'theme-card-play',
    title: 'ThemeCardPlay',
    owner: 'anime',
    summary:
      'Play button of an opening/ending card; it queues the track in the player.',
    component: ThemeCardPlay,
    fixture: {
      audioUrl: '/media/music/1/audio',
      title: 'Tank!',
      artist: 'Seatbelts',
      coverUrl: '/placeholder.webp',
      animeId: 1,
      animeTitle: 'Cowboy Bebop',
      themeLabel: 'OP1',
    },
    controls: [
      { name: 'title', label: 'Title', kind: 'text' },
      { name: 'artist', label: 'Artist', kind: 'text' },
      { name: 'themeLabel', label: 'Theme label', kind: 'text' },
    ],
    stageClass: 'flex justify-center',
  },
]
