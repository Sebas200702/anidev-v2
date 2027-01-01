/**
 * Puts the remote on "Retry" when an episode fails.
 *
 * @module domains/tv/components/TvPlayer/use-retry-focus
 * @remarks
 * The message and its button belong to the media layer, outside the controls.
 * They stay up under it, so changing the audio or the episode is one key away.
 */
import { useEffect } from 'react'

export const useRetryFocus = (
  hasFailed: boolean,
  showControls: () => void
): void => {
  useEffect(() => {
    if (!hasFailed) return
    showControls()
    // After the controls took the focus for themselves.
    const frame = requestAnimationFrame(() =>
      document
        .querySelector<HTMLElement>('[data-media-layer] button')
        ?.focus({ preventScroll: true })
    )
    return () => cancelAnimationFrame(frame)
  }, [hasFailed, showControls])
}
