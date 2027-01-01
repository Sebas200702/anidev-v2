/**
 * Reducer of the TV screen: sender messages, player changes and remote keys.
 *
 * @module domains/player/cast/tv-screen/util
 */
import {
  DEFAULT_TV_UI,
  type SenderMessage,
  type TvEpisode,
} from '@player/cast/protocol'
import { DEFAULT_SUBTITLE_STYLE } from '@player/constants'
import {
  BACK_KEYS,
  INFO_MS,
  NEXT_COUNTDOWN_MS,
  NEXT_WINDOW,
  SEEK_MS,
  SEEK_STEP,
  TOAST_MS,
  TOAST_TITLES,
} from './constants'
import type { TvCommand, TvEvent, TvModel } from './types'
import { activeSkip } from './view'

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

const isSame = (a: unknown, b: unknown) =>
  JSON.stringify(a) === JSON.stringify(b)

/** Identity of an episode: its facts arrive in steps and on every reload. */
export const episodeKey = (episode: TvEpisode | undefined) =>
  episode && `${episode.artworkUrl} ${episode.episodeNumber}`

/** Restarts the wait before the paused details, while paused. */
const stir = (model: TvModel, now: number): TvModel =>
  model.quietSince === undefined ? model : { ...model, quietSince: now }

function onMessage(
  model: TvModel,
  message: SenderMessage,
  now: number
): TvModel {
  if (message.type === 'episode') {
    const { episode } = message
    if (episodeKey(episode) === episodeKey(model.episode))
      return { ...model, episode }
    return { ...model, episode, nextAt: undefined, isNextDone: false }
  }
  const isNew =
    message.type === 'ui'
      ? !isSame(model.ui, message.ui)
      : !isSame(model.style, message.style)
  // Every load sends the settings again: only a real change is announced.
  const isChange =
    isNew && model.seen.includes(message.type) && model.state !== 'idle'
  const next = {
    ...(isChange ? stir(model, now) : model),
    seen: [...new Set([...model.seen, message.type])],
    toast: isChange
      ? { title: TOAST_TITLES[message.type], until: now + TOAST_MS }
      : model.toast,
  }
  return message.type === 'ui'
    ? { ...next, ui: message.ui }
    : { ...next, style: message.style }
}

/** Starts or drops the countdown as the position enters the last seconds. */
function withCountdown(model: TvModel, now: number): TvModel {
  const isDue =
    model.ui.upNext &&
    !model.isNextDone &&
    model.episode?.next !== undefined &&
    model.duration > 0 &&
    model.duration - model.position <= NEXT_WINDOW
  if (!isDue) return { ...model, nextAt: undefined }
  return { ...model, nextAt: model.nextAt ?? now + NEXT_COUNTDOWN_MS }
}

const askNext = (model: TvModel): Step => ({
  model: { ...model, nextAt: undefined, isNextDone: true },
  command: { type: 'next' },
})

function onKey(current: TvModel, key: string, now: number): Step {
  const model = stir(current, now)
  if (model.state === 'idle' || model.state === 'loading') return { model }
  const info = { ...model, infoUntil: now + INFO_MS }
  const seek = (to: number): Step => {
    const target = Math.min(Math.max(to, 0), model.duration || to)
    return {
      model: {
        ...info,
        position: target,
        seek: { delta: target - model.position, until: now + SEEK_MS },
      },
      command: { type: 'seek', to: target },
    }
  }
  if (key === 'Enter' && model.nextAt !== undefined) return askNext(model)
  const skip = activeSkip(model)
  if (key === 'Enter' && skip) return seek(skip.end)
  if (key === 'Enter' || key === 'MediaPlayPause')
    return { model: info, command: { type: 'toggle' } }
  if (key === 'ArrowRight') return seek(model.position + SEEK_STEP)
  if (key === 'ArrowLeft') return seek(model.position - SEEK_STEP)
  if (key === 'ArrowUp') return { model: info }
  if (key === 'ArrowDown') return { model: { ...model, infoUntil: 0 } }
  if (!BACK_KEYS.includes(key)) return { model }
  if (model.nextAt !== undefined)
    return { model: { ...model, nextAt: undefined, isNextDone: true } }
  return { model: { ...model, infoUntil: 0 } }
}

export function reduceTv(model: TvModel, event: TvEvent): Step {
  if (event.type === 'message')
    return { model: onMessage(model, event.message, event.now) }
  if (event.type === 'key') return onKey(model, event.key, event.now)
  if (event.type === 'tick')
    return model.nextAt !== undefined && event.now >= model.nextAt
      ? askNext(model)
      : { model }
  const { state, position, duration, now } = event
  const quietSince = state === 'paused' ? (model.quietSince ?? now) : undefined
  return {
    model: withCountdown(
      { ...model, state, position, duration, quietSince },
      now
    ),
  }
}
