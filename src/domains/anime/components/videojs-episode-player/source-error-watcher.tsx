/**
 * Reports fatal playback errors of the active source to its parent.
 *
 * @module anime/components/videojs-episode-player/source-error-watcher
 * @remarks
 * Render inside the player: it reads the Video.js store's `error` (set from
 * the media element's `error` event, which hls.js raises on fatal errors such
 * as a manifest the upstream refuses). Non-fatal errors are left to hls.js's
 * own recovery. Renders nothing.
 */
import { useEffect, useRef } from 'react'
import { usePlayer } from './episode-player-store'

interface Props {
  /** Called once per fatal error with the playback position at that moment. */
  onFatalError: (currentTime: number) => void
}

export const SourceErrorWatcher = ({ onFatalError }: Props) => {
  const error = usePlayer((s) => s.error)
  const currentTime = usePlayer((s) => s.currentTime)
  const latest = useRef({ onFatalError, currentTime })
  latest.current = { onFatalError, currentTime }

  useEffect(() => {
    if (!error) return
    if ('fatal' in error && error.fatal === false) return
    latest.current.onFatalError(latest.current.currentTime)
  }, [error])

  return null
}
