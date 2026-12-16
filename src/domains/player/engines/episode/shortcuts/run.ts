/**
 * Executes a shortcut action against the player (E12).
 *
 * @module domains/player/engines/episode/shortcuts/run
 * @remarks
 * Takes its collaborators as a context, so it needs no DOM: the shell passes
 * the real controls, tests pass spies.
 */
import { PLAYBACK_RATES } from '@player/constants'
import type { ShortcutAction } from './util'

const clamp = (value: number, min: number, max: number) =>
  Math.min(Math.max(value, min), max)

/** What an action may read and call. */
export interface ShortcutContext {
  position: number
  duration: number
  volume: number
  rate: number
  /** Skippable segment under the playhead, if any. */
  segmentEnd?: number
  /** First subtitle language, and the one showing now. */
  subtitleLanguage: string | null
  defaultSubtitle?: string
  toggle: () => void
  seek: (seconds: number) => void
  setVolume: (volume: number) => void
  setRate: (rate: number) => void
  toggleMute: () => void
  toggleFullscreen: () => void
  togglePip: () => void
  selectSubtitle: (language: string | null) => void
  goNext: () => void
  goPrevious: () => void
}

/** Next speed in the list, clamped at the ends. */
const stepRate = (rate: number, direction: 1 | -1) => {
  const index = PLAYBACK_RATES.findIndex((option) => option >= rate)
  const current = index === -1 ? PLAYBACK_RATES.length - 1 : index
  return PLAYBACK_RATES[
    clamp(current + direction, 0, PLAYBACK_RATES.length - 1)
  ] as number
}

/** Runs the action. */
export const runShortcut = (
  action: ShortcutAction,
  ctx: ShortcutContext
): void => {
  const end = ctx.duration > 0 ? ctx.duration : Number.POSITIVE_INFINITY
  switch (action.type) {
    case 'toggle':
      ctx.toggle()
      break
    case 'seek-by':
      ctx.seek(clamp(ctx.position + action.seconds, 0, end))
      break
    case 'seek-percent':
      ctx.seek((ctx.duration * action.percent) / 100)
      break
    case 'volume-by':
      ctx.setVolume(clamp(ctx.volume + action.delta, 0, 1))
      break
    case 'rate-by':
      ctx.setRate(stepRate(ctx.rate, action.direction))
      break
    case 'mute':
      ctx.toggleMute()
      break
    case 'fullscreen':
      ctx.toggleFullscreen()
      break
    case 'pip':
      ctx.togglePip()
      break
    case 'subtitles':
      ctx.selectSubtitle(
        ctx.subtitleLanguage === null ? (ctx.defaultSubtitle ?? null) : null
      )
      break
    case 'next':
      ctx.goNext()
      break
    case 'previous':
      ctx.goPrevious()
      break
    case 'skip':
      if (ctx.segmentEnd !== undefined) ctx.seek(ctx.segmentEnd)
  }
}
