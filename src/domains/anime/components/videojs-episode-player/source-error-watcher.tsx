/**
 * Reports failed playback of the active source to its parent.
 *
 * @module anime/components/videojs-episode-player/source-error-watcher
 * @remarks
 * Render inside the player. A failure is a fatal error in the Video.js store
 * (set from the media element's `error` event, which hls.js raises on fatal
 * errors such as a manifest the upstream refuses) or a startup stall: nothing
 * loaded within the timeout, as when the request dies at the network layer.
 * Non-fatal errors are left to hls.js's own recovery, and buffering after
 * playback started is never a failure. Renders nothing.
 */
import { useEffect, useRef } from 'react'
import { usePlayer } from './episode-player-store'
import {
  createStartupStallWatch,
  isFatalPlaybackError,
  type StartupStallWatch,
} from '@player/engines/episode/failover'

interface Props {
  /** Called once per failure with the playback position at that moment. */
  onFatalError: (currentTime: number) => void
}

export const SourceErrorWatcher = ({ onFatalError }: Props) => {
  const error = usePlayer((s) => s.error)
  const currentTime = usePlayer((s) => s.currentTime)
  const duration = usePlayer((s) => s.duration)
  const canPlay = usePlayer((s) => s.canPlay)
  const latest = useRef({ onFatalError, currentTime })
  latest.current = { onFatalError, currentTime }
  const hasLoaded = canPlay || duration > 0 || currentTime > 0
  const stallWatch = useRef<StartupStallWatch | undefined>(undefined)

  useEffect(() => {
    if (!isFatalPlaybackError(error)) return
    latest.current.onFatalError(latest.current.currentTime)
  }, [error])

  useEffect(() => {
    const watch = createStartupStallWatch(() =>
      latest.current.onFatalError(latest.current.currentTime)
    )
    stallWatch.current = watch
    return watch.dispose
  }, [])

  useEffect(() => {
    if (hasLoaded) stallWatch.current?.markLoaded()
  }, [hasLoaded])

  return null
}
