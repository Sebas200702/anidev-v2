/**
 * Rendition control of the lab: pins an hls.js level by a dropdown choice.
 *
 * @module domains/search/components/scene-hash-lab/rendition
 */
import type Hls from 'hls.js'

/** Dropdown values of the rendition control. */
export type Rendition =
  | 'auto'
  | 'lowest'
  | 'highest'
  | 'max-360'
  | 'max-480'
  | 'max-720'

/** Index of the level to pin (`-1` = auto) for `choice`. */
export const pickLevel = (heights: number[], choice: Rendition): number => {
  if (heights.length === 0 || choice === 'auto') return -1
  const order = heights.map((h, i) => ({ h, i })).sort((a, b) => a.h - b.h)
  if (choice === 'lowest') return order[0].i
  if (choice === 'highest') return order[order.length - 1].i
  const cap = Number(choice.slice(4))
  const fit = order.filter((l) => l.h <= cap)
  return (fit.length ? fit[fit.length - 1] : order[0]).i
}

/** Pins (or releases) the level; `capLevelToPlayerSize` stays off. */
export const applyRendition = (hls: Hls | null, choice: Rendition) => {
  if (!hls) return
  hls.currentLevel = pickLevel(
    hls.levels.map((l) => l.height),
    choice
  )
}
