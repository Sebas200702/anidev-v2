/**
 * Resolves the provider list to show for the active chapter snapshot.
 *
 * @module domains/player/services/manga-session/switch-provider
 */
import { clientText } from '@shared/i18n/translate/client'
import type { MangaReaderEngine } from '@player/engines/manga'
import type { SessionStore } from './store'
import type { MangaSessionState } from './types'

export const buildSyncedChapterState = (
  engine: MangaReaderEngine,
  current: MangaSessionState,
  isNewContext: boolean
): Partial<MangaSessionState> => {
  const snapshot = engine.getSnapshot()
  const ref = engine.getRef()
  const engineProviders = [...engine.getProviders()]
  let providers = current.providers
  if (engineProviders.length > 0) providers = engineProviders
  else if (isNewContext) providers = []
  return {
    zoom: current.position === snapshot.position ? current.zoom : 1,
    status: snapshot.status === 'ended' ? 'ended' : 'ready',
    position: snapshot.position,
    total: snapshot.duration,
    pages: engine.getPages(),
    reading: engine.reading.state,
    language: ref?.language ?? current.language,
    provider: engine.getProvider(),
    providers,
    ...(isNewContext ? { serverNotice: null } : {}),
  }
}

export const switchSessionProvider = async (
  store: SessionStore,
  engine: MangaReaderEngine | undefined,
  provider: string,
  sync: () => void
): Promise<void> => {
  const switched = await engine?.switchProvider(provider)
  if (!switched && engine?.hasPendingSwitch()) return
  if (switched) {
    store.setState({ serverNotice: null, menu: null })
    sync()
    return
  }
  store.setState({
    serverNotice: clientText(
      'This server could not load the chapter. Try another one.'
    ),
  })
}
