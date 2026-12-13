/**
 * Manga reader session: engine state mirrored for the UI, plus its controls.
 *
 * @module domains/player/services/manga-session/service
 * @remarks
 * The reader UI reads `store` and calls `controls`, never the engine. The
 * session follows the {@link MangaReaderEngine} the registry created, loads
 * the chapter list and languages, and keeps the reader's own preferences.
 */
import type { MangaReaderEngine } from '@player/engines/manga'
import type { MangaChapterInfo } from '@player/manga-sources'
import type { PageAnimation } from '@player/utils/manga-animation'
import type { VisualSettings } from '@player/utils/manga-visual'
import type { FitMode } from '@player/utils/manga-zoom'
import { findChapterContext } from './chapters'
import { savePrefs } from './prefs'
import { createSearchControls } from './search'
import type { SearchControls } from './search'
import { createSessionStore } from './store'
import type { SessionStore } from './store'
import type { MangaMenu, MangaSessionDeps, MangaSessionState } from './types'

/** Imperative actions of the reader UI. */
export interface MangaSessionControls extends SearchControls {
  next(): void
  previous(): void
  seek(page: number): void
  /** Reports a loaded page's real size (wide-page detection). */
  reportPageSize(index: number, width: number, height: number): void
  setReading(change: Partial<MangaSessionState['reading']>): void
  openNext(): void
  openPrevious(): void
  setFit(fit: FitMode): void
  setZoom(zoom: number): void
  setAnimation(animation: PageAnimation): void
  setVisual(change: Partial<VisualSettings>): void
  setMenu(menu: MangaMenu): void
  toggleChrome(): void
  setImmersive(isImmersive: boolean): void
  toggleTray(): void
}

/** A running session. */
export interface MangaSession {
  store: SessionStore
  controls: MangaSessionControls
  /** Follows `engine`; returns the unbind function. */
  bind(engine: MangaReaderEngine): () => void
}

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
    const { position } = store.getState()
    store.setState({
      zoom: position === snapshot.position ? store.getState().zoom : 1,
      status: snapshot.status === 'ended' ? 'ended' : 'ready',
      position: snapshot.position,
      total: snapshot.duration,
      pages: engine.getPages(),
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

  const open = (chapter: MangaChapterInfo | null) =>
    chapter && deps.openChapter(chapter)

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
    reportPageSize(index, width, height) {
      engine?.reportPageSize(index, width, height)
      sync()
    },
    setReading: (change) => engine?.setReading(change),
    ...createSearchControls(store, () => engine, sync),
    openNext: () => open(store.getState().next),
    openPrevious: () => open(store.getState().previous),
    setFit: (fit) => savePreference({ fit, zoom: 1 }),
    setZoom: (zoom) => store.setState({ zoom }),
    setAnimation: (animation) => savePreference({ animation }),
    setVisual: (change) =>
      savePreference({ visual: { ...store.getState().visual, ...change } }),
    setMenu: (menu) => store.setState({ menu }),
    toggleChrome: () =>
      store.setState((s) => ({ isChromeVisible: !s.isChromeVisible })),
    setImmersive: (isImmersive) =>
      store.setState({ isImmersive, isChromeVisible: false, menu: null }),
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
