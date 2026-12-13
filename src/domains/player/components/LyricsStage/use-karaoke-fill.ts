/**
 * Syllable fill of the active line.
 *
 * @module domains/player/components/LyricsStage/use-karaoke-fill
 * @remarks
 * One rAF loop. Only the active line has `[data-lyric-syl]` spans, so the
 * loop walks those: a binary search finds the syllable being sung and only
 * the ones between the previous and the current cursor are rewritten
 * (`--p`, plus `--p`/`--k` on letters of held syllables). Words get a
 * `data-state` only when it changes. Nothing re-renders React.
 * With `prefers-reduced-motion` only the word state changes.
 */
import { type RefObject, useEffect } from 'react'
import { collectKaraoke, paintKaraoke } from './karaoke-paint'
import { getClockMs } from './use-active-line'

/** Keeps the fill of the syllables under `rootRef` in step with the clock. */
export const useKaraokeFill = (
  rootRef: RefObject<HTMLElement | null>,
  activeIndex: number,
  offsetMs: number,
  isPlaying: boolean
) => {
  useEffect(() => {
    const root = rootRef.current
    if (!root || activeIndex < 0) return
    const track = collectKaraoke(root)
    const isReduced = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches
    const paint = () => paintKaraoke(track, getClockMs() + offsetMs, isReduced)
    paint()
    if (!isPlaying) return
    let frame = requestAnimationFrame(function tick() {
      paint()
      frame = requestAnimationFrame(tick)
    })
    return () => cancelAnimationFrame(frame)
  }, [rootRef, activeIndex, offsetMs, isPlaying])
}
