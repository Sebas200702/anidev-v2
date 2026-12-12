/**
 * Active lyric line of the playing track.
 *
 * @module domains/player/components/LyricsStage/use-active-line
 */
import { playerStore } from '@player/stores/use-player-store/store'
import { getPositionAt } from '@player/utils/playback-position'
import { findActiveLine } from '@player/utils/lyric-timing'
import type { LyricLine } from '@player/utils/lyric-timing'
import { useEffect, useState } from 'react'

/** Playback position in milliseconds, advanced by the wall clock. */
export const getClockMs = (): number =>
  getPositionAt(playerStore.getState().playback, Date.now()) * 1000

/**
 * Index of the line being sung (`-1` before the first or when unsynced),
 * checked every frame while playing and once when paused or seeked.
 */
export const useActiveLine = (
  lines: LyricLine[],
  isSynced: boolean,
  offsetMs: number,
  isPlaying: boolean,
  position: number
): number => {
  const [index, setIndex] = useState(-1)
  // biome-ignore lint/correctness/useExhaustiveDependencies: `position` re-checks after a seek while paused
  useEffect(() => {
    if (!isSynced) return setIndex(-1)
    const check = () => setIndex(findActiveLine(lines, getClockMs(), offsetMs))
    check()
    if (!isPlaying) return
    let frame = requestAnimationFrame(function tick() {
      check()
      frame = requestAnimationFrame(tick)
    })
    return () => cancelAnimationFrame(frame)
  }, [lines, isSynced, offsetMs, isPlaying, position])
  return index
}
