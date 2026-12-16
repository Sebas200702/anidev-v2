/**
 * Showcase entry for the manga media gallery.
 *
 * @module domains/manga/showcase/entries-gallery
 */
import type { ShowcaseEntry } from '@components/showcase'
import MangaMediaGallery from '../components/manga-media-gallery/manga-media-gallery.astro'
import { loadMangaGallery } from './loaders'

export const mangaGalleryEntries: readonly ShowcaseEntry[] = [
  {
    slug: 'manga-media-gallery',
    title: 'MangaMediaGallery',
    owner: 'manga',
    summary:
      'Volume covers, blurred past the reading progress, and the banner.',
    component: MangaMediaGallery,
    fixture: {
      malId: 2,
      title: 'Berserk',
      gallery: {
        covers: [1, 2, 3, 4].map((volume) => ({
          volume,
          url: `/media/manga/2/volume/${volume}`,
        })),
        bannerUrl: '/media/manga/2/banner',
      },
    },
    load: loadMangaGallery,
    controls: [
      { name: 'title', label: 'Title', kind: 'text' },
      { name: 'gallery.covers', label: 'Covers (JSON)', kind: 'json' },
      { name: 'gallery.bannerUrl', label: 'Banner', kind: 'text' },
    ],
    presets: [
      { label: 'covers only', values: { 'gallery.bannerUrl': '' } },
      { label: 'banner only', values: { 'gallery.covers': '[]' } },
    ],
  },
]
