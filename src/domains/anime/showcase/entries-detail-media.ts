/**
 * Showcase entries for the detail page's aside, media gallery and related.
 *
 * @module domains/anime/showcase/entries-detail-media
 * @remarks
 * Both load from the detail-page services and fall back to the Cowboy Bebop
 * fixtures.
 *
 * @see {@link module:domains/anime/showcase/entries-details}
 */
import AnimeInfoAside from '@anime/components/anime-info-aside/anime-info-aside.astro'
import AnimeMediaGallery from '@anime/components/anime-media-gallery/anime-media-gallery.astro'
import AnimeRelated from '@anime/components/anime-related/anime-related.astro'
import {
  animeDetailsFixture,
  animeFullFixture,
  animeMediaFixture,
  animeRelatedFixture,
} from '@anime/fixtures'
import type { ShowcaseEntry } from '@components/showcase'
import { loadFromDetailPage } from './loaders-details'
import { mediaSchema } from './schemas'

/** Information aside, media gallery and related works. */
export const detailMediaEntries: readonly ShowcaseEntry[] = [
  {
    slug: 'anime-info-aside',
    title: 'AnimeInfoAside',
    owner: 'anime',
    summary: 'Information list and genre chips; unknown rows are omitted.',
    component: AnimeInfoAside,
    fixture: { full: animeFullFixture },
    load: loadFromDetailPage(({ full }) => ({ full })),
    controls: [
      { name: 'full.episodes', label: 'Episodes', kind: 'number' },
      { name: 'full.duration', label: 'Duration', kind: 'text' },
      { name: 'full.airedFrom', label: 'Aired from (ISO)', kind: 'text' },
      { name: 'full.airedTo', label: 'Aired to (ISO)', kind: 'text' },
      { name: 'full.source', label: 'Source', kind: 'text' },
      { name: 'full.rating', label: 'Rating', kind: 'text' },
    ],
    presets: [
      { label: 'airing', values: { 'full.airedTo': '', 'full.episodes': '0' } },
      { label: 'unknown rating', values: { 'full.rating': 'Unknown' } },
    ],
    stageClass: 'max-w-sm',
  },
  {
    slug: 'anime-media-gallery',
    title: 'AnimeMediaGallery',
    owner: 'anime',
    summary:
      'Bento grid: featured 2×2, posters tall, banners wide; image tiles open the viewer; chips filter videos/images.',
    component: AnimeMediaGallery,
    fixture: {
      media: animeMediaFixture,
      title: animeDetailsFixture.title,
      backdropUrl: animeDetailsFixture.bannerImageUrl,
    },
    load: loadFromDetailPage(({ details, media }) =>
      media?.length
        ? { media, title: details.title, backdropUrl: details.bannerImageUrl }
        : undefined
    ),
    controls: [
      {
        name: 'media',
        label: 'Media (JSON)',
        kind: 'json',
        schema: mediaSchema,
      },
      { name: 'backdropUrl', label: 'Video backdrop URL', kind: 'text' },
      { name: 'limit', label: 'Limit (tiles)', kind: 'number' },
      { name: 'viewAllHref', label: 'View all href', kind: 'text' },
    ],
    presets: [
      {
        label: 'images only',
        values: { media: JSON.stringify(animeMediaFixture.slice(1)) },
      },
      {
        label: 'overview (limit 9)',
        values: { limit: '9', viewAllHref: '#media' },
      },
    ],
  },
  {
    slug: 'anime-related',
    title: 'AnimeRelated',
    owner: 'anime',
    summary: 'Anime cards for related works, each tagged with its relation.',
    component: AnimeRelated,
    fixture: { related: animeRelatedFixture },
    load: loadFromDetailPage(({ related }) =>
      related ? { related } : undefined
    ),
    controls: [
      { name: 'related', label: 'Related (JSON)', kind: 'json' },
      { name: 'compact', label: 'Compact row', kind: 'boolean' },
    ],
    presets: [{ label: 'compact (overview)', values: { compact: 'true' } }],
  },
]
