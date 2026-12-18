/**
 * The chain of the page.
 *
 * @module domains/player/engines/audio-chain/shared-chain
 */
import { createAudioChain } from './chain'
import type { AudioChain } from './types'

/** The one chain of the page: songs, episodes and previews share it. */
export const sharedAudioChain: AudioChain = createAudioChain()
