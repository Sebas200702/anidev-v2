/**
 * Picture side of a music crossfade.
 *
 * @module domains/player/engines/audio/picture-fade
 * @remarks
 * Two engines overlap during a crossfade, each with its own video element
 * stacked in the shared surface (the incoming one on top). The incoming
 * picture dissolves in over the outgoing one, which stays fully visible
 * underneath until its engine is dropped, so there is never a gap. Muting
 * (`setVolume(0)`) never hides it; only an instant fade to silence (a warming
 * engine) does, and any later volume brings it back. The fade
 * is a script animation: following the next track moves the player island
 * to the new page, and moving an element cancels its CSS transitions.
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
  let shown = '1'
  const show = (isShown: boolean, durationMs: number) => {
    const video = elements.getVideo()
    if (!video) return
    const target = isShown ? '1' : '0'
    const running = video.getAnimations?.() ?? []
    // Mid-fade, start from where the running fade has got to.
    const from = running.length > 0 ? getComputedStyle(video).opacity : shown
    for (const animation of running) animation.cancel()
    shown = target
    video.style.opacity = target
    if (durationMs > 0 && video.animate)
      video.animate([{ opacity: from }, { opacity: target }], {
        duration: durationMs,
        easing: 'linear',
      })
  }
  return {
    fade(target, durationMs) {
      isFadedOut = target <= 0
      // The outgoing picture stays under the incoming one (stacked above it)
      // until its engine is dropped: fading it too showed the page behind
      // whenever the incoming video had no frame yet. Only an instant fade
      // to silence (a warming engine) hides it.
      if (isFadedOut && durationMs > 0) return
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
