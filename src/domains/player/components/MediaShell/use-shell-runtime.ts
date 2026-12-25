/**
 * Starts the player runtime once, for the lifetime of the persistent shell.
 *
 * @module domains/player/components/MediaShell/use-shell-runtime
 * @remarks
 * Persistence of prefs and queue, the coordinator (engines, preload, play
 * log) and the Media Session. Nothing here runs on the server.
 */
import { startAudioBridge } from '@player/engines/audio-chain/bridge'
import {
  createCoordinator,
  playbackControls,
  setActiveControls,
} from '@player/services/coordinator'
import { createEngineRegistry } from '@player/services/engine-registry'
import { createMediaSession } from '@player/services/media-session'
import { startNoticeToasts } from '@player/services/notice-toasts'
import { initPreviewLifecycle } from '@player/services/preview'
import { setActiveExtrasControls } from '@player/services/music-extras'
import { logMusicPlay } from '@player/services/play-log'
import { startPlayerPersistence } from '@player/stores/use-player-store/persist'
import { type RefObject, useEffect } from 'react'

/**
 * @param surfaceRef - Element the engines attach their media elements to
 */
export const useShellRuntime = (
  surfaceRef: RefObject<HTMLElement | null>
): void => {
  useEffect(() => {
    const coordinator = createCoordinator({
      registry: createEngineRegistry(),
      getSurface: () => surfaceRef.current,
      logPlay: (item) => logMusicPlay(item),
    })
    setActiveControls(coordinator.controls)
    setActiveExtrasControls(coordinator.extras)
    const stopCoordinator = coordinator.start()
    const stopPreview = initPreviewLifecycle()
    const stopPersistence = startPlayerPersistence()
    const stopAudio = startAudioBridge()
    const stopSession = createMediaSession({ controls: playbackControls })
    const stopNotices = startNoticeToasts()
    return () => {
      stopSession()
      stopNotices()
      stopPreview()
      stopAudio()
      stopPersistence()
      stopCoordinator()
      setActiveControls(undefined)
      setActiveExtrasControls(undefined)
    }
  }, [surfaceRef])
}
