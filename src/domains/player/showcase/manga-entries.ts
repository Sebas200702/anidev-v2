/**
 * Showcase entries of the manga reader surfaces.
 *
 * @module domains/player/showcase/manga-entries
 * @remarks
 * The manga dock is the real `PlayerDock`; the rest render the presentational
 * bar and overlays with fixture data.
 */
import MangaDockBarShowcase from '@player/components/MangaDockBar/MangaDockBarShowcase.astro'
import MangaReaderPartsShowcase from '@player/components/MangaReader/MangaReaderPartsShowcase.astro'
import PlayerDock from '@player/components/PlayerDock/PlayerDock.astro'
import type { ShowcaseEntry } from '@components/showcase'
import { mangaBarFixture, mangaItemFixture } from '../fixtures'

/** Manga dock, docked page bar and reader overlays. */
export const mangaShowcaseEntries: readonly ShowcaseEntry[] = [
  {
    slug: 'manga-dock',
    title: 'PlayerDock · manga',
    owner: 'player',
    summary:
      'Docked manga reader: tall reading frame plus the page bar. Open a chapter, turn pages, switch language; navigate away and the cover with the current page floats in the mini-player.',
    component: PlayerDock,
    fixture: { item: mangaItemFixture },
    controls: [
      { name: 'item.resourceId', label: 'Resource id', kind: 'text' },
      { name: 'item.payload.mangaId', label: 'Manga id', kind: 'text' },
      { name: 'item.payload.chapterId', label: 'Chapter id', kind: 'text' },
      { name: 'item.payload.language', label: 'Language', kind: 'text' },
      { name: 'item.payload.mangaType', label: 'Manga type', kind: 'text' },
      { name: 'item.title', label: 'Title', kind: 'text' },
    ],
    stageClass: 'max-w-5xl mt-0!',
  },
  {
    slug: 'manga-dock-bar',
    title: 'MangaDockBar',
    owner: 'player',
    summary:
      'Page-based docked bar: hero next-page button following the direction, page counter, sectioned track, metadata line with the dashed next-chapter ticket, tickets and quiet icons.',
    component: MangaDockBarShowcase,
    fixture: mangaBarFixture,
    controls: [
      {
        name: 'direction',
        label: 'Direction',
        kind: 'select',
        options: ['rtl', 'ltr', 'vertical'],
      },
      {
        name: 'openMenu',
        label: 'Open menu',
        kind: 'select',
        options: ['language', 'reading', 'fit'],
      },
      { name: 'counter', label: 'Counter', kind: 'text' },
      { name: 'position', label: 'Page index', kind: 'number' },
      { name: 'hasNextChapter', label: 'Next chapter', kind: 'boolean' },
      { name: 'isTrayOpen', label: 'Thumbnails open', kind: 'boolean' },
    ],
    stageClass: 'max-w-3xl mt-0!',
  },
  {
    slug: 'manga-reader-parts',
    title: 'MangaReader overlays',
    owner: 'player',
    summary:
      'Chapter-end card, empty-chapter state (searching, retry, other languages), thumbnail tray and the settings sheet (page animation, background, brightness, margin crop, night filter) over the reading surface.',
    component: MangaReaderPartsShowcase,
    fixture: { part: 'end', isReducedMotion: false },
    controls: [
      {
        name: 'part',
        label: 'Part',
        kind: 'select',
        options: ['end', 'tray', 'settings', 'unavailable', 'searching'],
      },
      { name: 'isReducedMotion', label: 'Reduced motion', kind: 'boolean' },
    ],
    stageClass: 'max-w-3xl',
  },
]
