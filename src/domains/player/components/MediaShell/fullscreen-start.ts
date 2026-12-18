/**
 * Starts an episode in full screen, if the viewer asked for it.
 *
 * @module domains/player/components/MediaShell/fullscreen-start
 * @remarks
 * A browser only enters full screen after a gesture. The request runs when
 * the episode starts playing, which is usually right after the click that
 * opened it; when the browser refuses, the next press or key tries once more.
 */
import { playerStore } from '@player/stores/use-player-store/store'
import { selectCurrentItem } from '@player/stores/use-player-store/selectors'
import type { MediaItem, PlaybackStatus } from '@player/types'
import { useEffect } from 'react'
import { getMediaLayer, isLayerFullscreen } from './browser'

interface Input {
  isEnabled: boolean
  kind: MediaItem['kind'] | undefined
  status: PlaybackStatus
  uid: string | undefined
  /** Episode that already had its turn. */
  handledUid: string | undefined
  isFullscreen: boolean
}

/** Whether the episode that plays now should be put in full screen. */
export const shouldStartFullscreen = ({
  isEnabled,
  kind,
  status,
  uid,
  handledUid,
  isFullscreen,
}: Input): boolean =>
  isEnabled &&
  kind === 'episode' &&
  status === 'playing' &&
  uid !== undefined &&
  uid !== handledUid &&
  !isFullscreen

const request = (): Promise<void> | undefined =>
  getMediaLayer()?.requestFullscreen()

export const useFullscreenStart = (): void => {
  useEffect(() => {
    let handledUid: string | undefined
    let retry: (() => void) | undefined
    const clearRetry = () => {
      if (!retry) return
      document.removeEventListener('pointerdown', retry)
      document.removeEventListener('keydown', retry)
      retry = undefined
    }
    const retryOnce = () => {
      clearRetry()
      request()?.catch(() => undefined)
    }
    const armRetry = () => {
      retry = retryOnce
      document.addEventListener('pointerdown', retryOnce, { once: true })
      document.addEventListener('keydown', retryOnce, { once: true })
    }
    const check = () => {
      const state = playerStore.getState()
      const item = selectCurrentItem(state)
      if (item?.uid !== handledUid) clearRetry()
      if (
        !shouldStartFullscreen({
          isEnabled: state.prefs.controls.isFullscreenStart,
          kind: item?.kind,
          status: state.playback.status,
          uid: item?.uid,
          handledUid,
          isFullscreen: isLayerFullscreen(),
        })
      )
        return
      handledUid = item?.uid
      request()?.catch(armRetry)
    }
    check()
    const unsubscribe = playerStore.subscribe(check)
    return () => {
      unsubscribe()
      clearRetry()
    }
  }, [])
}
