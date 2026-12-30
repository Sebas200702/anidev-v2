/**
 * The reader's language pick: switches the engine and remembers the choice.
 *
 * @module domains/player/services/manga-session/switch-language
 */
import { clientText } from '@shared/i18n/translate/client'
import type { MangaReaderEngine } from '@player/engines/manga'
import { saveLanguage } from './prefs'
import type { SessionStore } from './store'
import type { MangaSessionDeps } from './types'

/**
 * Moves the engine to `language` keeping the page, persisting the choice per
 * manga; when the chapter has no such language only the notice is set.
 */
export const switchSessionLanguage = async (
  deps: MangaSessionDeps,
  store: SessionStore,
  engine: MangaReaderEngine | undefined,
  language: string,
  sync: () => void
): Promise<void> => {
  const { chapterNumber } = store.getState()
  const switched = await engine?.switchLanguage(language)
  // A later pick replaced this one: it decides what the reader shows.
  if (!switched && engine?.hasPendingSwitch()) return
  if (switched) {
    saveLanguage(switched.mangaId, language, deps.storage)
    store.setState({ languageNotice: null, menu: null })
    sync()
    return
  }
  store.setState({
    languageNotice: clientText(
      'Chapter {number} is not available in {language}.',
      { number: chapterNumber ?? '', language: language.toUpperCase() }
    ),
  })
}
