/**
 * What is on screen for a model at a given time.
 *
 * @module domains/player/cast/tv-screen/view
 */
import { SKIP_BUTTON_HIDE_MS } from '@player/constants'
import { bottomPercent } from '@player/utils/subtitle-style/util'
import { aimAt } from './aim'
import {
  PAUSED_DETAILS_MS,
  SUBTITLES_OVER_INFO,
  SUBTITLES_OVER_PREVIEW,
  SUBTITLE_ROOM_PERCENT,
} from './constants'
import type { TvModel, TvView } from './types'

const SCREENS = { playing: 'watching' } as const

export const activeSkip = (model: TvModel) =>
  model.ui.skipTicket && model.state === 'playing'
    ? model.episode?.skips.find(
        ({ start, end }) => model.position >= start && model.position < end
      )
    : undefined

/** The ticket leaves after a while and returns with the info bar. */
export const visibleSkip = (model: TvModel, now: number) => {
  const skip = activeSkip(model)
  const isFresh = now - (model.skipSeen?.at ?? now) < SKIP_BUTTON_HIDE_MS
  return isFresh || now < model.infoUntil ? skip : undefined
}

/** The segment the playhead is in keeps the time it was entered. */
export const seenSkip = (model: TvModel, now: number): TvModel['skipSeen'] => {
  const start = activeSkip(model)?.start
  if (start === undefined) return undefined
  return model.skipSeen?.start === start ? model.skipSeen : { start, at: now }
}

export function tvView(model: TvModel, now: number): TvView {
  const { state, ui, episode, nextAt, quietSince } = model
  const aimTo = aimAt(model, now)
  const isSeeking = aimTo !== undefined && state !== 'idle' && state !== 'error'
  const current = state === 'playing' ? SCREENS.playing : state
  const screen = isSeeking ? 'seeking' : current
  const isOnVideo = screen !== 'idle' && screen !== 'loading'
  const next = episode?.next ?? model.track?.next
  const skip = isSeeking ? undefined : visibleSkip(model, now)
  const showInfo =
    screen === 'paused' ||
    screen === 'seeking' ||
    (screen === 'watching' && now < model.infoUntil)
  const showDetails =
    screen === 'paused' &&
    quietSince !== undefined &&
    now - quietSince >= PAUSED_DETAILS_MS
  const isSeekingScreen = screen === 'seeking'
  const showThumbnail =
    ui.thumbnails &&
    ui.progressBar &&
    showInfo &&
    !showDetails &&
    !isSeekingScreen
  // The scene preview takes room over the bar while seeking.
  const overBar = isSeekingScreen ? SUBTITLES_OVER_PREVIEW : SUBTITLES_OVER_INFO
  const subtitleFloor = showInfo ? overBar : 0
  const { position, size } = model.style
  // With no subtitles the ticket rests right over whatever is under them.
  const room = (SUBTITLE_ROOM_PERCENT * size) / 100
  const cardBottom = model.hasText
    ? bottomPercent(Math.max(position, subtitleFloor)) + room
    : bottomPercent(subtitleFloor)
  return {
    screen,
    cardBottom,
    showInfo,
    subtitleFloor,
    showDetails,
    showClock: ui.clock && isOnVideo && screen !== 'error',
    skip,
    showThumbnail,
    toast:
      model.toast && now < model.toast.until ? model.toast.title : undefined,
    aimTo,
    isLeaving: model.isLeaving,
    switching: model.switching?.to,
    isIntro:
      Boolean(model.track) &&
      !model.switching &&
      (screen === 'loading' || now < (model.introUntil ?? 0)),
    seekDelta: aimTo === undefined ? undefined : aimTo - model.position,
    upNext:
      next && nextAt !== undefined
        ? { ...next, seconds: Math.max(0, Math.ceil((nextAt - now) / 1000)) }
        : undefined,
  }
}
