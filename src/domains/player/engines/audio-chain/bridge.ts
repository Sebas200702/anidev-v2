/**
 * Keeps the chain and the songs' normalizer on the audio preferences.
 *
 * @module domains/player/engines/audio-chain/bridge
 */
import { musicControls, patchMusicSession } from '@player/engines/audio/session'
import { playerStore } from '@player/stores/use-player-store/store'
import type { AudioPrefs } from '@player/types'
import { sharedAudioChain } from './shared-chain'
import type { AudioChain } from './types'

type Store = Pick<typeof playerStore, 'getState' | 'subscribe'>

/**
 * Applies the audio preferences now and at each change.
 *
 * @returns A function that stops it.
 */
export const startAudioBridge = (
  store: Store = playerStore,
  chain: AudioChain = sharedAudioChain
): (() => void) => {
  const apply = (audio: AudioPrefs, previous?: AudioPrefs) => {
    chain.apply(audio)
    if (audio.normalize === previous?.normalize) return
    patchMusicSession({ normalize: audio.normalize })
    musicControls.setNormalize(audio.normalize)
  }
  apply(store.getState().prefs.audio)
  return store.subscribe((state, previous) => {
    if (state.prefs.audio !== previous.prefs.audio)
      apply(state.prefs.audio, previous.prefs.audio)
  })
}
