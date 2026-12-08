/**
 * Persists watch progress and restores the start position.
 *
 * @module anime/components/videojs-episode-player/watch-progress-sync
 * @remarks
 * Renders nothing. Reuses the watch page's `createProgressTracker` so saving
 * keeps the same throttle and payload rules as the hls.js player.
 */
import { useEffect, useMemo, useRef } from 'react'
import { createProgressTracker } from '../episode-player/watch-progress'
import { usePlayer } from './episode-player-store'

interface WatchProgressSyncProps {
  malId: number
  episodeId?: number
  episodeNumber: number
  /** Seconds to resume from once the media can seek. */
  initialTime?: number
}

export const WatchProgressSync = ({
  malId,
  episodeId,
  episodeNumber,
  initialTime,
}: WatchProgressSyncProps) => {
  const store = usePlayer()
  const currentTime = usePlayer((s) => s.currentTime)
  const duration = usePlayer((s) => s.duration)
  const paused = usePlayer((s) => s.paused)
  const ended = usePlayer((s) => s.ended)
  const restored = useRef(false)

  const tracker = useMemo(
    () => createProgressTracker({ malId, episodeId, episodeNumber }),
    [malId, episodeId, episodeNumber]
  )

  useEffect(() => {
    if (restored.current || !initialTime || duration <= 0) return
    restored.current = true
    void store.seek(Math.min(initialTime, duration - 1))
  }, [store, initialTime, duration])

  useEffect(() => {
    if (duration > 0 && !paused)
      void tracker.onTimeUpdate(currentTime, duration)
  }, [tracker, currentTime, duration, paused])

  // Latest position, read by the pause/ended transitions without re-firing them.
  const position = useRef({ currentTime, duration })
  position.current = { currentTime, duration }

  useEffect(() => {
    const { currentTime: time, duration: total } = position.current
    if (paused && time > 0) void tracker.onPause(time, total)
  }, [tracker, paused])

  useEffect(() => {
    const { currentTime: time, duration: total } = position.current
    if (ended) void tracker.onEnded(time, total)
  }, [tracker, ended])

  return null
}
