/**
 * Reducer of the TV screen: sender messages, player changes and remote keys.
 *
 * @module domains/player/cast/tv-screen/util
 */
import { DEFAULT_TV_UI } from '@player/cast/protocol'
import { DEFAULT_SUBTITLE_STYLE } from '@player/constants'
import {
  BACK_KEYS,
  INFO_MS,
  NEXT_WINDOW,
  SONG_OVER_MS,
  TOAST_MS,
  TOGGLE_KEYS,
} from './constants'
import { onAimKey } from './aim'
import { expire, finished, withChanging } from './changing'
import { episodeKey, onMessage, stir, withSaid } from './messages'
import { onLeaveKey } from './holds-back'
import { onReaderKey } from './reader-keys'
import type { TvCommand, TvEvent, TvModel } from './types'
import { activeSkip, seenSkip, visibleSkip } from './view'

export const createTvModel = (): TvModel => ({
  ui: DEFAULT_TV_UI,
  style: DEFAULT_SUBTITLE_STYLE,
  state: 'idle',
  position: 0,
  duration: 0,
  infoUntil: 0,
  isNextDone: false,
  seen: [],
})

type Step = { model: TvModel; command?: TvCommand }

/**
 * Offers what follows during the last seconds. The end itself moves on: this
 * only counts down to it.
 */
function withCountdown(model: TvModel, now: number): TvModel {
  const next = model.episode?.next ?? model.track?.next
  const isAsked = model.state === 'idle' && model.nextAt !== undefined
  // The wait after the end, or the question, outlives the video.
  if (isAsked && next) return model
  const left = model.duration - model.position
  const wait = next?.wait ?? 0
  const isDue =
    model.ui.upNext &&
    !model.isNextDone &&
    next !== undefined &&
    model.duration > 0 &&
    left <= NEXT_WINDOW
  return { ...model, nextAt: isDue ? now + (left + wait) * 1000 : undefined }
}

const askNext = (model: TvModel): Step => ({
  model: { ...model, nextAt: undefined, isNextDone: true },
  command: { type: 'next' },
})

function onKey(current: TvModel, key: string, now: number): Step {
  const model = stir(current, now)
  // The question of the order stays once the video is over.
  const isAnswer = key === 'Enter' || BACK_KEYS.includes(key)
  const isAsked = model.nextAt !== undefined && isAnswer
  const isBlank = model.state === 'idle' || model.state === 'loading'
  if (isBlank && !isAsked) return { model }
  if (model.state === 'error' && key === 'Enter')
    return { model, command: { type: 'retry' } }
  const info = { ...model, infoUntil: now + INFO_MS }
  const aimed = onAimKey(info, key, now)
  if (aimed) return aimed
  if (key === 'Enter' && model.nextAt !== undefined) return askNext(model)
  const skip = visibleSkip(model, now)
  if (key === 'Enter' && skip)
    return {
      model: { ...info, position: skip.end },
      command: { type: 'seek', to: skip.end },
    }
  if (TOGGLE_KEYS.includes(key))
    return { model: info, command: { type: 'toggle' } }
  if (key === 'ArrowUp') return { model: info }
  if (key === 'ArrowDown') return { model: { ...model, infoUntil: 0 } }
  if (!BACK_KEYS.includes(key)) return { model }
  if (model.nextAt !== undefined) {
    const stayed = { ...model, nextAt: undefined, isNextDone: true }
    return { model: stayed, command: { type: 'stay' } }
  }
  return { model: { ...model, infoUntil: 0 } }
}

export { episodeKey }

export function reduceTv(model: TvModel, event: TvEvent): Step {
  if (event.type === 'message')
    return { model: onMessage(model, event.message, event.now) }
  if (event.type === 'key') {
    // A held OK repeats the key: only the first press toggles.
    const isHeld = event.repeat && TOGGLE_KEYS.includes(event.key)
    if (isHeld) return { model }
    const leave = onLeaveKey(model, event.key, event.now)
    if (leave) return leave
    const step = model.chapter
      ? onReaderKey(model, event.key, event.now)
      : onKey(model, event.key, event.now)
    return withChanging(model, step, event.now)
  }
  if (event.type === 'subtitles') {
    const { label, now } = event
    const title = label ? `Subtitles: ${label}` : 'Subtitles off'
    const toast = { title, until: now + TOAST_MS }
    return { model: { ...stir(model, now), toast } }
  }
  if (event.type === 'say') return { model: withSaid(model, event) }
  // No chapter stays over a video or a song, whatever the messages did.
  if (event.type === 'ended') return { model: finished(model, event.now) }
  if (event.type === 'load') {
    const to = model.switching && { ...model.switching, isLoaded: true }
    const switching = event.isPage ? undefined : to
    const loaded = { ...model, switching, isOver: false }
    return {
      model: event.isPage
        ? loaded
        : { ...loaded, chapter: undefined, isZoomed: false },
    }
  }
  if (event.type === 'tick') return { model: expire(model, event.now) }
  if (event.type === 'text') return { model: { ...model, hasText: event.isOn } }
  const { state, position, duration, now } = event
  // A finished player reports itself paused at the start.
  const isGoing = state === 'playing' || state === 'buffering'
  if (model.isOver && !isGoing) return { model }
  const quietSince = state === 'paused' ? (model.quietSince ?? now) : undefined
  const idleSince = state === 'idle' ? (model.idleSince ?? now) : undefined
  const isOver = now - (idleSince ?? now) >= SONG_OVER_MS
  const isKept = model.track?.next?.ask
  const track = isOver && !isKept ? undefined : model.track
  const times = { quietSince, idleSince }
  // The screen of a mode change stays until the new one is on.
  const isSettled = state === 'playing' || state === 'paused'
  // A change of mode asked for late has no load to wait for: it plays.
  const isOn = model.switching?.isLoaded || model.switching?.to !== 'item'
  const isDone = isSettled && (model.switching?.isLoaded || state === 'playing')
  const switching = isOn && isDone ? undefined : model.switching
  const heard = { state, position, duration, isOver: false }
  const moved = { ...model, ...times, ...heard, track, switching }
  const skipSeen = seenSkip(moved, now)
  return { model: withCountdown({ ...moved, skipSeen }, now) }
}
