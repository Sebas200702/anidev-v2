/**
 * Zustand store of the reader session.
 *
 * @module domains/player/services/manga-session/store
 */
import { createStore } from 'zustand/vanilla'
import { loadPrefs } from './prefs'
import type { MangaSessionDeps, MangaSessionState } from './types'

export const createSessionStore = (deps: MangaSessionDeps) =>
  createStore<MangaSessionState>()(() => ({
    status: 'idle',
    position: 0,
    total: 0,
    pages: [],
    reading: { mode: 'single', direction: 'rtl' },
    language: '',
    languages: [],
    chapterNumber: null,
    chapters: [],
    previous: null,
    next: null,
    zoom: 1,
    isChromeVisible: false,
    isImmersive: false,
    isTrayOpen: false,
    menu: null,
    isSearching: false,
    languageMiss: null,
    lastStep: 'next',
    ...loadPrefs(deps.storage),
  }))

/** Store of one session. */
export type SessionStore = ReturnType<typeof createSessionStore>
