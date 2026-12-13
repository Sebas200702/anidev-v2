/**
 * Per-word fill of the active line.
 *
 * @module domains/player/components/LyricsStage/use-karaoke-fill
 * @remarks
 * Writes `--p` (0-100%) on every `[data-lyric-word]` of the stage straight
 * from the playback clock, so the fill is smooth without re-rendering React
 * every frame.
 */
import { getWordFill } from '@player/utils/lyric-timing'
import { type RefObject, useEffect } from 'react'
import { getClockMs } from './use-active-line'

/** Keeps the fill of the words under `rootRef` in step with the clock. */
export const useKaraokeFill = (
  rootRef: RefObject<HTMLElement | null>,
  activeIndex: number,
  offsetMs: number,
  isPlaying: boolean
) => {
  useEffect(() => {
    const root = rootRef.current
    if (!root || activeIndex < 0) return
    const words = [...root.querySelectorAll<HTMLElement>('[data-lyric-word]')]
    const paint = () => {
      const now = getClockMs() + offsetMs
      for (const element of words) {
        const startMs = Number(element.dataset.start)
        const endMs = Number(element.dataset.end)
        const fill = getWordFill({ text: '', startMs, endMs }, now)
        element.style.setProperty('--p', `${(fill * 100).toFixed(1)}%`)
      }
    }
    paint()
    if (!isPlaying) return
    let frame = requestAnimationFrame(function tick() {
      paint()
      frame = requestAnimationFrame(tick)
    })
    return () => cancelAnimationFrame(frame)
  }, [rootRef, activeIndex, offsetMs, isPlaying])
}
