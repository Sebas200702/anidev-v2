/**
 * The sound of the episode's `<video>`: through the shared chain when it can.
 *
 * @module domains/player/engines/episode/audio-route
 * @remarks
 * Streams come from this origin (`/api/stream`), so the element can be
 * wrapped. When it cannot (no gesture yet, another origin, no Web Audio) the
 * video plays on its own and the volume stays on the element.
 */
import type {
  AudioChain,
  ElementRoute,
} from '@player/engines/audio-chain/types'

/** Handle over the video's volume. */
export interface VideoAudio {
  /** Sends the video through the chain; safe to call on every play. */
  connect(): Promise<void>
  setVolume(volume: number): void
}

export const createVideoAudio = (
  video: HTMLVideoElement,
  chain: AudioChain
): VideoAudio => {
  let route: ElementRoute | undefined
  return {
    async connect() {
      route ??= await chain.route(video, 'anime')
    },
    setVolume(volume) {
      if (route) route.setVolume(volume)
      else video.volume = volume
    },
  }
}
