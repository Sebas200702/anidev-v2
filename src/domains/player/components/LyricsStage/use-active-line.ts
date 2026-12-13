/**
 * Active lyric line of the playing track.
 *
 * @module domains/player/components/LyricsStage/use-active-line
 */
import { playerStore } from '@player/stores/use-player-store/store'
import {
  createLyricClock,
  getAnchoredMs,
  selectActiveLine,
} from '@player/utils/lyric-timing'
import type { LyricLine } from '@player/utils/lyric-timing'
import { useEffect, useRef, useState } from 'react'

const clock = createLyricClock()

/**
 * Playback position in milliseconds for the lyrics: anchored on the last
 * `timeupdate`, capped when stale, smoothed so it never steps back, and
 * shifted by the output-latency lookahead.
 */
export const getClockMs = (): number => {
  const { playback } = playerStore.getState()
  const { position, wallClock } = playback.positionAt
  const isPlaying = playback.status === 'playing'
  const raw = getAnchoredMs(
    { position, wallClock, rate: playback.rate, isPlaying },
    Date.now()
  )
  return clock.read(raw, performance.now(), isPlaying, playback.rate)
}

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
  const previous = useRef(-1)
  // biome-ignore lint/correctness/useExhaustiveDependencies: `position` re-checks after a seek while paused
  useEffect(() => {
    if (!isSynced) return setIndex(-1)
    const check = () => {
      const next = selectActiveLine(
        lines,
        getClockMs(),
        offsetMs,
        previous.current
      )
      previous.current = next
      setIndex(next)
    }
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
