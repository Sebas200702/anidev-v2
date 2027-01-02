/**
 * Zustand store of the reader session.
 *
 * @module domains/player/services/manga-session/store
 */
import { createStore } from 'zustand/vanilla'
import { loadPrefs } from './prefs'
import type { MangaSessionDeps, MangaSessionState } from './types'

/** Chapter-bound state while the next chapter is still loading. */
export const EMPTY_CHAPTER: Partial<MangaSessionState> = {
  status: 'loading',
  position: 0,
  total: 0,
  pages: [],
  zoom: 1,
  language: '',
  languages: [],
  languageNotice: null,
  provider: null,
  providers: [],
  serverNotice: null,
  chapterNumber: null,
  chapters: [],
  previous: null,
  next: null,
}

export const createSessionStore = (deps: MangaSessionDeps) =>
  createStore<MangaSessionState>()(() => ({
    status: 'idle',
    position: 0,
    total: 0,
    pages: [],
    reading: { mode: 'single', direction: 'rtl' },
    language: '',
    languages: [],
    languageNotice: null,
    provider: null,
    providers: [],
    serverNotice: null,
    chapterNumber: null,
    chapters: [],
    previous: null,
    next: null,
    zoom: 1,
    isNarrow: false,
    isChromeVisible: false,
    isImmersive: false,
    isTrayOpen: false,
    menu: null,
    lastStep: 'next',
    ...loadPrefs(deps.storage),
  }))

/** Store of one session. */
export type SessionStore = ReturnType<typeof createSessionStore>
