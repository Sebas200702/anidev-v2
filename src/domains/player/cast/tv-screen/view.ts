/**
 * What is on screen for a model at a given time.
 *
 * @module domains/player/cast/tv-screen/view
 */
import {
  PAUSED_DETAILS_MS,
  SUBTITLES_OVER_INFO,
  SUBTITLES_OVER_SKIP,
} from './constants'
import type { TvModel, TvView } from './types'

const SCREENS = { playing: 'watching' } as const

export const activeSkip = (model: TvModel) =>
  model.ui.skipTicket && model.state === 'playing'
    ? model.episode?.skips.find(
        ({ start, end }) => model.position >= start && model.position < end
      )
    : undefined

export function tvView(model: TvModel, now: number): TvView {
  const { state, ui, episode, nextAt, quietSince } = model
  const seek = model.seek && now < model.seek.until ? model.seek : undefined
  const isSeeking = seek && state !== 'idle' && state !== 'error'
  const current = state === 'playing' ? SCREENS.playing : state
  const screen = isSeeking ? 'seeking' : current
  const isOnVideo = screen !== 'idle' && screen !== 'loading'
  const next = episode?.next
  const skip = isSeeking ? undefined : activeSkip(model)
  const showInfo =
    screen === 'paused' ||
    screen === 'seeking' ||
    (screen === 'watching' && now < model.infoUntil)
  const overSkip = skip ? SUBTITLES_OVER_SKIP : 0
  return {
    screen,
    showInfo,
    subtitleFloor: showInfo ? SUBTITLES_OVER_INFO : overSkip,
    showDetails:
      screen === 'paused' &&
      quietSince !== undefined &&
      now - quietSince >= PAUSED_DETAILS_MS,
    showClock: ui.clock && isOnVideo && screen !== 'error',
    skip,
    toast:
      model.toast && now < model.toast.until ? model.toast.title : undefined,
    seekDelta: seek?.delta,
    upNext:
      next && nextAt !== undefined
        ? { ...next, seconds: Math.max(0, Math.ceil((nextAt - now) / 1000)) }
        : undefined,
  }
}
