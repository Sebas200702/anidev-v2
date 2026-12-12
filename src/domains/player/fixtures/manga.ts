/**
 * Manga item, pages and bar fixtures.
 *
 * @module domains/player/fixtures/manga
 */
import type { MediaItem } from '@player/types'
import { enhanceTicketFixture } from './enhance'

/** Manga chapter item; the page API serves the chapter `118` of manga `2`. */
export const mangaItemFixture: MediaItem = {
  uid: 'showcase-manga-1',
  kind: 'manga',
  resourceId: 'manga:118',
  title: 'Sousou no Frieren',
  subtitle: 'Cap. 118',
  artworkUrl: '/placeholder.webp',
  transition: { crossfadeSeconds: 0, autoAdvance: false },
  payload: {
    sourceId: 'api',
    mangaId: '2',
    chapterId: '118',
    language: 'es',
    mangaType: 'manga',
  },
}

/** Pages for the tray showcase; every thumbnail is the placeholder. */
export const mangaPagesFixture = Array.from({ length: 12 }, (_, index) => ({
  index,
  url: '/placeholder.webp',
}))

/** Props of the docked manga bar showcase. */
export const mangaBarFixture = {
  counter: '014 / 048',
  sections: Array.from({ length: 48 }, () => 1),
  position: 13,
  total: 48,
  direction: 'rtl',
  mode: 'single',
  language: 'es',
  languages: ['es', 'en'],
  fit: 'height',
  zoomLabel: '100%',
  metaLine: 'CAP. 118 · ES · RTL',
  hasNextChapter: true,
  isTrayOpen: false,
  isImmersive: false,
  enhance: enhanceTicketFixture,
  openMenu: null,
}
