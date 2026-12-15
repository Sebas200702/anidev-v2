/**
 * Picture side of a music crossfade.
 *
 * @module domains/player/engines/audio/picture-fade
 * @remarks
 * Two engines overlap during a crossfade, each with its own video element
 * stacked in the shared surface (the incoming one on top). Fading only the
 * audio left the outgoing picture until it was destroyed and then cut, often
 * to black. The picture now follows the fade: out with the outgoing track,
 * in over it with the incoming one. Muting (`setVolume(0)`) never hides it;
 * only a fade to silence does, and any later volume brings it back.
 */
import type { MusicElements } from './elements'

/** Fades the video picture alongside the gain. */
export interface PictureFade {
  /** Follows a gain fade to `target` over `durationMs`. */
  fade(target: number, durationMs: number): void
  /** A volume set after a fade to silence shows the picture again. */
  onVolume(value: number): void
  /** Applies the current state to a video created after the fade. */
  sync(): void
}

/** Creates the picture fade over the engine's elements. */
export const createPictureFade = (elements: MusicElements): PictureFade => {
  let isFadedOut = false
  const show = (isShown: boolean, durationMs: number) => {
    const video = elements.getVideo()
    if (!video) return
    video.style.transitionDuration = `${Math.max(durationMs, 0)}ms`
    video.style.opacity = isShown ? '1' : '0'
  }
  return {
    fade(target, durationMs) {
      isFadedOut = target <= 0
      show(!isFadedOut, durationMs)
    },
    sync() {
      if (isFadedOut) show(false, 0)
    },
    onVolume(value) {
      if (!isFadedOut || value <= 0) return
      isFadedOut = false
      show(true, 0)
    },
  }
}
