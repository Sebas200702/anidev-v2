/**
 * Pauses when the viewer changes tabs, if they asked for it.
 *
 * @module domains/player/components/MediaShell/use-pause-on-hidden
 */
import { playbackControls } from '@player/services/coordinator/controls'
import { playerStore } from '@player/stores/use-player-store/store'
import { useEffect } from 'react'

export const usePauseOnHidden = (): void => {
  useEffect(() => {
    const onChange = () => {
      const { prefs, playback } = playerStore.getState()
      if (
        document.visibilityState === 'hidden' &&
        prefs.controls.pauseOnHidden &&
        playback.status === 'playing'
      ) {
        playbackControls.pause()
      }
    }
    document.addEventListener('visibilitychange', onChange)
    return () => document.removeEventListener('visibilitychange', onChange)
  }, [])
}
