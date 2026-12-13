/**
 * Controls that look for pages: language switch and retry.
 *
 * @module domains/player/services/manga-session/search
 * @remarks
 * Both can take a while (the source may still be finding chapters), so they
 * raise `isSearching` for the reader's loading scrim; a switch the source
 * cannot serve is remembered in `languageMiss` for a friendly note.
 */
import type { MangaReaderEngine } from '@player/engines/manga'
import type { SessionStore } from './store'

/** Imperative actions that search for pages. */
export interface SearchControls {
  switchLanguage(language: string): Promise<void>
  /** Asks for the pages of the chapter on screen again. */
  retry(): Promise<void>
}

/** Builds the search controls over the current engine. */
export const createSearchControls = (
  store: SessionStore,
  getEngine: () => MangaReaderEngine | undefined,
  sync: () => void
): SearchControls => ({
  async switchLanguage(language) {
    store.setState({ isSearching: true, languageMiss: null })
    const switched = await getEngine()?.switchLanguage(language)
    store.setState({
      isSearching: false,
      languageMiss: switched ? null : language,
    })
    if (switched) sync()
  },
  async retry() {
    store.setState({ isSearching: true, languageMiss: null })
    const isReloaded = await getEngine()?.reloadPages()
    store.setState({ isSearching: false })
    if (isReloaded) sync()
  },
})
