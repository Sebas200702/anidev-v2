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
  /** Names the anime that plays, for the volume normalizer. */
  setAnime(malId: number): void
  setVolume(volume: number): void
}

export const createVideoAudio = (
  video: HTMLVideoElement,
  chain: AudioChain
): VideoAudio => {
  let route: ElementRoute | undefined
  let anime: number | undefined
  return {
    async connect() {
      if (route) return
      route = await chain.route(video, 'anime')
      if (anime !== undefined) route?.normalize(anime)
    },
    setAnime(malId) {
      anime = malId
      route?.normalize(malId)
    },
    setVolume(volume) {
      if (route) route.setVolume(volume)
      else video.volume = volume
    },
  }
}
