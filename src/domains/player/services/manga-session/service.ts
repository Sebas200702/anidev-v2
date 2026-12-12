/**
 * Manga reader session: engine state mirrored for the UI, plus its controls.
 *
 * @module domains/player/services/manga-session/service
 * @remarks
 * The reader UI never talks to the engine: it reads `store` and calls
 * `controls`. The session follows whichever {@link MangaReaderEngine} the
 * registry created, loads the chapter list and languages of the chapter on
 * screen, and keeps the reader's own preferences (fit, animation, visual).
 */
import type { MangaReaderEngine } from '@player/engines/manga'
import type { MangaChapterInfo } from '@player/manga-sources'
import type { PageAnimation } from '@player/utils/manga-animation'
import type { VisualSettings } from '@player/utils/manga-visual'
import type { FitMode } from '@player/utils/manga-zoom'
import { createStore } from 'zustand/vanilla'
import { findChapterContext } from './chapters'
import { loadPrefs, savePrefs } from './prefs'
import type { MangaMenu, MangaSessionDeps, MangaSessionState } from './types'

/** Imperative actions of the reader UI. */
export interface MangaSessionControls {
  next(): void
  previous(): void
  seek(page: number): void
  setReading(change: Partial<MangaSessionState['reading']>): void
  switchLanguage(language: string): Promise<void>
  openNext(): void
  openPrevious(): void
  setFit(fit: FitMode): void
  setAnimation(animation: PageAnimation): void
  setVisual(change: Partial<VisualSettings>): void
  setMenu(menu: MangaMenu): void
  toggleChrome(): void
  toggleTray(): void
}

/** A running session. */
export interface MangaSession {
  store: ReturnType<typeof createSessionStore>
  controls: MangaSessionControls
  /** Follows `engine`; returns the unbind function. */
  bind(engine: MangaReaderEngine): () => void
}

const createSessionStore = (deps: MangaSessionDeps) =>
  createStore<MangaSessionState>()(() => ({
    status: 'idle',
    position: 0,
    total: 0,
    reading: { mode: 'single', direction: 'rtl' },
    language: '',
    languages: [],
    chapterNumber: null,
    chapters: [],
    previous: null,
    next: null,
    isChromeVisible: false,
    isTrayOpen: false,
    menu: null,
    lastStep: 'next',
    ...loadPrefs(deps.storage),
  }))

/** Creates a session; nothing is followed until `bind`. */
export const createMangaSession = (deps: MangaSessionDeps): MangaSession => {
  const store = createSessionStore(deps)
  let engine: MangaReaderEngine | undefined
  let contextKey = ''

  const refreshContext = async (language: string, chapterId: string) => {
    const ref = engine?.getRef()
    if (!ref) return
    const [languages, chapters] = await Promise.all([
      deps.source.listLanguages(ref.mangaId),
      deps.source.listChapters(ref.mangaId, language),
    ])
    if (engine?.getRef()?.chapterId !== chapterId) return
    const context = findChapterContext(chapters, chapterId)
    store.setState({
      languages,
      chapters,
      chapterNumber: context.number,
      previous: context.previous,
      next: context.next,
    })
  }

  const sync = () => {
    const ref = engine?.getRef()
    if (!engine || !ref) return
    const snapshot = engine.getSnapshot()
    store.setState({
      status: snapshot.status === 'ended' ? 'ended' : 'ready',
      position: snapshot.position,
      total: snapshot.duration,
      reading: engine.reading.state,
      language: ref.language,
    })
    const key = `${ref.language}:${ref.chapterId}`
    if (key === contextKey) return
    contextKey = key
    void refreshContext(ref.language, ref.chapterId)
  }

  const savePreference = (change: Partial<MangaSessionState>) => {
    store.setState(change)
    const { fit, animation, visual } = store.getState()
    savePrefs({ fit, animation, visual }, deps.storage)
  }

  const open = (chapter: MangaChapterInfo | null) => {
    if (chapter) deps.openChapter(chapter)
  }

  const controls: MangaSessionControls = {
    next() {
      store.setState({ lastStep: 'next' })
      engine?.next()
    },
    previous() {
      store.setState({ lastStep: 'previous' })
      engine?.previous()
    },
    seek: (page) => engine?.seek(page),
    setReading: (change) => engine?.setReading(change),
    async switchLanguage(language) {
      if (await engine?.switchLanguage(language)) sync()
    },
    openNext: () => open(store.getState().next),
    openPrevious: () => open(store.getState().previous),
    setFit: (fit) => savePreference({ fit }),
    setAnimation: (animation) => savePreference({ animation }),
    setVisual: (change) =>
      savePreference({ visual: { ...store.getState().visual, ...change } }),
    setMenu: (menu) => store.setState({ menu }),
    toggleChrome: () =>
      store.setState((s) => ({ isChromeVisible: !s.isChromeVisible })),
    toggleTray: () => store.setState((s) => ({ isTrayOpen: !s.isTrayOpen })),
  }

  return {
    store,
    controls,
    bind(target) {
      engine = target
      contextKey = ''
      const stop = target.subscribe(sync)
      sync()
      return () => {
        stop()
        if (engine === target) engine = undefined
      }
    },
  }
}
