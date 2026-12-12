/**
 * Public exports for the manga reader session.
 *
 * @module domains/player/services/manga-session
 */
export { findChapterContext } from './chapters'
export { MANGA_PREFS_KEY } from './prefs'
export { createMangaSession } from './service'
export type { MangaSession, MangaSessionControls } from './service'
export type { MangaMenu, MangaSessionDeps, MangaSessionState } from './types'
export { getMangaSession } from './singleton'
