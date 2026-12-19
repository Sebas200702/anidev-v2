/**
 * Manga reader session: engine state mirrored for the UI, plus its controls.
 *
 * @module domains/player/services/manga-session/service
 * @remarks
 * The reader UI reads `store` and calls `controls`, never the engine. The
 * session follows the {@link MangaReaderEngine} the registry created, loads
 * the chapter list and languages, and keeps the reader's own preferences.
 */
import type { MangaReaderEngine, ReadingState } from '@player/engines/manga'
import type { MangaChapterInfo } from '@player/manga-sources'
import { refreshChapterContext } from './context'
import { mangaLanguageSetting } from '@player/services/language-setting'
import {
  loadLanguage,
  loadPrefs,
  loadReading,
  onPrefsChange,
  saveReading,
  savePrefs,
} from './prefs'
import { switchSessionLanguage } from './switch-language'
import { createSessionStore, EMPTY_CHAPTER } from './store'
import type { MangaSessionControls, MangaSession } from './session-types'
import type { MangaSessionDeps, MangaSessionState } from './types'

export type { MangaSession, MangaSessionControls } from './session-types'

/** Creates a session; nothing is followed until `bind`. */
export const createMangaSession = (deps: MangaSessionDeps): MangaSession => {
  const store = createSessionStore(deps)
  let engine: MangaReaderEngine | undefined
  let contextKey = ''
  let chosenReading: ReadingState | undefined = loadPrefs(deps.storage).reading

  const sync = () => {
    if (!engine) return
    const ref = engine.getRef()
    if (!ref) {
      // The engine is opening a chapter: show none of the previous one.
      contextKey = ''
      store.setState(EMPTY_CHAPTER)
      return
    }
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
    void refreshChapterContext(
      deps,
      store,
      engine,
      ref.language,
      ref.chapterId,
      loadLanguage(ref.mangaId, deps.storage) ?? mangaLanguageSetting()
    )
  }

  onPrefsChange(deps.storage, ({ reading, ...prefs }) => {
    chosenReading = reading
    store.setState(prefs)
    if (reading) engine?.setReading(reading)
  })

  const savePreference = (change: Partial<MangaSessionState>) => {
    store.setState(change)
    const { fit, animation, visual } = store.getState()
    savePrefs({ fit, animation, visual, reading: chosenReading }, deps.storage)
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
    setReading(change) {
      engine?.setReading(change)
      if (!engine) return
      chosenReading = engine.reading.state
      const mangaId = engine.getRef()?.mangaId
      if (mangaId) saveReading(mangaId, chosenReading, deps.storage)
      savePreference({})
    },
    switchLanguage: (language) =>
      switchSessionLanguage(deps, store, engine, language, sync),
    openNext: () => open(store.getState().next),
    openPrevious: () => open(store.getState().previous),
    openChapter(chapter) {
      store.setState({ menu: null })
      open(chapter)
    },
    setFit: (fit) => savePreference({ fit, zoom: 1 }),
    setZoom: (zoom) => store.setState({ zoom }),
    setAnimation: (animation) => savePreference({ animation }),
    setVisual: (change) =>
      savePreference({ visual: { ...store.getState().visual, ...change } }),
    setMenu: (menu) => store.setState({ menu, languageNotice: null }),
    toggleChrome: () =>
      store.setState((s) => ({ isChromeVisible: !s.isChromeVisible })),
    setImmersive: (isImmersive) =>
      store.setState({ isImmersive, isChromeVisible: false, menu: null }),
    setNarrow(isNarrow) {
      engine?.reading.setNarrow(isNarrow)
      store.setState({ isNarrow })
    },
    toggleTray: () => store.setState((s) => ({ isTrayOpen: !s.isTrayOpen })),
  }

  return {
    store,
    controls,
    getTitleReading: (mangaId) => loadReading(mangaId, deps.storage),
    getPreferredLanguage: (mangaId) =>
      loadLanguage(mangaId, deps.storage) ?? mangaLanguageSetting(),
    bind(target) {
      engine = target
      contextKey = ''
      // A fresh engine has nothing loaded yet: never show the last chapter.
      if (!target.getRef()) store.setState(EMPTY_CHAPTER)
      target.reading.setNarrow(store.getState().isNarrow)
      if (chosenReading) target.setReading(chosenReading)
      const stop = target.subscribe(sync)
      sync()
      return () => {
        stop()
        if (engine === target) engine = undefined
      }
    },
  }
}
