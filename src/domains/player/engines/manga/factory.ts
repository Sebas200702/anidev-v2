/**
 * Builds the shell's manga engine and hands it to the reader session.
 *
 * @module domains/player/engines/manga/factory
 */
import {
  getMangaSession,
  mangaSource,
} from '@player/services/manga-session/singleton'
import { createMangaProgressSync, MangaProgressStore } from './progress'
import { MangaReaderEngine } from './reader'

/** Creates the engine over the API source and binds the session to it. */
export const createMangaEngine = (): MangaReaderEngine => {
  const session = getMangaSession()
  const sync = createMangaProgressSync()
  // Page exit: send the last position that the throttle held back.
  globalThis.addEventListener?.('pagehide', sync.flush)
  const engine = new MangaReaderEngine({
    source: mangaSource,
    progress: new MangaProgressStore(globalThis.localStorage, sync),
    preferredLanguage: session.getPreferredLanguage,
    readingFor: session.getTitleReading,
  })
  session.bind(engine)
  return engine
}
