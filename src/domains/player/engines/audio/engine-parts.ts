/**
 * The collaborators of one music engine, wired together.
 *
 * @module domains/player/engines/audio/engine-parts
 */
import { createAudioChain } from '@player/engines/audio-chain/chain'
import { createLoudnessTracker } from '@player/engines/audio-chain/loudness-tracker'
import { sharedAudioChain } from '@player/engines/audio-chain/shared-chain'
import type { MusicItem } from '@player/types'
import { getLevelStorage } from '@player/utils/loudness'
import { createEngineChanges } from './engine-changes'
import type { AudioEngineDeps } from './engine-deps'
import { createPlaybackCommands } from './engine-playback'
import { createMusicElements } from './elements'
import { createEventHub } from './events'
import { createAudioGraph } from './graph'
import { createLoadHandover } from './load-handover'
import { createPictureFade } from './picture-fade'
import { createVideoFallback } from './video-fatal'

/** What the parts read from the engine's own state. */
export interface EngineState {
  signal: AbortSignal
  getItem: () => MusicItem | undefined
  getRate: () => number
  getVolume: () => number
  isLoading: () => boolean
}

/** Creates and wires every collaborator of an engine. */
export const createEngineParts = (
  deps: AudioEngineDeps,
  state: EngineState
) => {
  const hub = createEventHub(
    (isBuffering) => changes.setBuffering(isBuffering),
    () => void fallback.start()
  )
  const elements = createMusicElements(deps, hub)
  const chain = deps.createContext
    ? createAudioChain(deps.createContext)
    : sharedAudioChain
  const graph = createAudioGraph(chain)
  const loudness = createLoudnessTracker({
    kind: 'music',
    readPower: graph.readPower,
    setGain: graph.setNormalization,
    isEnabled: () => changes.getNormalize(),
    storage: deps.storage ?? getLevelStorage(),
  })
  const changes = createEngineChanges({
    graph,
    signal: state.signal,
    elements,
    loudness,
    hub,
    getItem: state.getItem,
    getRate: state.getRate,
  })
  const playback = createPlaybackCommands({
    elements,
    graph,
    loudness,
    changes,
    getVolume: state.getVolume,
    getFallback: () => fallback,
  })
  const fallback = createVideoFallback({
    elements,
    changes,
    hub,
    loudness,
    signal: state.signal,
    getItem: state.getItem,
    getRate: state.getRate,
    isBusy: () => state.isLoading() || changes.isSwitching(),
    play: playback.play,
  })
  return {
    hub,
    elements,
    chain,
    graph,
    loudness,
    changes,
    playback,
    fallback,
    handover: createLoadHandover(),
    picture: createPictureFade(elements),
  }
}
