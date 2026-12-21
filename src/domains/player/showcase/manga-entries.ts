/**
 * Showcase entries of the manga reader surfaces.
 *
 * @module domains/player/showcase/manga-entries
 * @remarks
 * The manga dock is the real `PlayerDock`; the rest render the presentational
 * bar and overlays with fixture data.
 */
import MangaChapterListShowcase from '@player/components/MangaChapterList/manga-chapter-list-showcase.astro'
import MangaDockBarShowcase from '@player/components/MangaDockBar/manga-dock-bar-showcase.astro'
import MangaReaderPartsShowcase from '@player/components/MangaReader/manga-reader-parts-showcase.astro'
import MiniMangaShowcase from '@player/components/MiniPlayer/mini-manga-showcase.astro'
import PlayerDock from '@player/components/player-dock/player-dock.astro'
import type { ShowcaseEntry } from '@components/showcase'
import { mangaBarFixture, mangaItemFixture } from '@player/fixtures'
import {
  textControl,
  numberControl,
  booleanControl,
  selectControl,
} from './controls'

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
      textControl('item.resourceId', 'Resource id'),
      textControl('item.payload.mangaId', 'Manga id'),
      textControl('item.payload.chapterId', 'Chapter id'),
      textControl('item.payload.language', 'Language'),
      textControl('item.payload.mangaType', 'Manga type'),
      textControl('item.title', 'Title'),
    ],
    stageClass: 'max-w-5xl mt-0!',
  },
  {
    slug: 'manga-dock-bar',
    title: 'MangaDockBar',
    owner: 'player',
    summary:
      'Docked reader bar on the shared ControlBar, as the manga figure draws it: next-page hero, page numbers around the sectioned track, previous page and thumbnails, the gear and the immersive view; meta line below.',
    component: MangaDockBarShowcase,
    fixture: mangaBarFixture,
    controls: [
      selectControl('direction', 'Direction', ['rtl', 'ltr', 'vertical']),
      textControl('counter', 'Counter'),
      numberControl('position', 'Page index'),
      textControl('item', 'Item'),
      textControl('summary', 'Summary'),
      booleanControl('isTrayOpen', 'Thumbnails open'),
    ],
    stageClass: 'max-w-3xl mt-0!',
  },
  {
    slug: 'manga-reader-chapters',
    title: 'MangaChapterList · reader drawer',
    owner: 'player',
    summary:
      'Chapter drawer of the reader: number and title per row, read and current state, listbox with arrow keys, opens on the current chapter. Never names a source.',
    component: MangaChapterListShowcase,
    fixture: { chapterCount: 24, currentNumber: 12 },
    controls: [
      numberControl('chapterCount', 'Chapters'),
      numberControl('currentNumber', 'Current chapter'),
    ],
    stageClass: 'max-w-3xl',
  },
  {
    slug: 'manga-reader-parts',
    title: 'MangaReader overlays',
    owner: 'player',
    summary:
      'Chapter-end card, thumbnail tray and the settings sheet (page animation, background, brightness, margin crop, night filter) over the reading surface.',
    component: MangaReaderPartsShowcase,
    fixture: {
      part: 'end',
      direction: 'rtl',
      isTrayOpen: false,
    },
    controls: [
      selectControl('part', 'Part', [
        'end',
        'tray',
        'immersive',
        'hidden-chrome',
        'empty',
        'page-error',
      ]),
      selectControl('direction', 'Direction', ['rtl', 'ltr', 'vertical']),
      booleanControl('isTrayOpen', 'Thumbnails open'),
    ],
    stageClass: 'max-w-3xl',
  },
  {
    slug: 'mini-player-manga',
    title: 'MiniPlayer · manga',
    owner: 'player',
    summary:
      'Reader card of the mini-player (mockup FIG. 28): grip strip, current page, title with chapter and page counter, previous and next page, open reader and close, and a flush page line. No play/pause: a chapter is read, not played.',
    component: MiniMangaShowcase,
    fixture: {
      title: 'Houseki no Kuni',
      subtitle: 'Ch. 61',
      artworkUrl: mangaItemFixture.artworkUrl,
      pageCounter: '12 / 48',
      progress: 0.25,
    },
    controls: [
      textControl('title', 'Title'),
      textControl('subtitle', 'Chapter'),
      textControl('artworkUrl', 'Current page'),
      textControl('pageCounter', 'Page counter'),
      numberControl('progress', 'Progress (0-1)'),
    ],
    stageClass: 'max-w-md',
  },
]
