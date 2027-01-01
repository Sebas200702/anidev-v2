/**
 * Reducer of the TV screen: sender messages, player changes and remote keys.
 *
 * @module domains/player/cast/tv-screen/util
 */
import { DEFAULT_TV_UI, type SenderMessage } from '@player/cast/protocol'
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

function onMessage(
  model: TvModel,
  message: SenderMessage,
  now: number
): TvModel {
  if (message.type === 'episode')
    return {
      ...model,
      episode: message.episode,
      nextAt: undefined,
      isNextDone: false,
    }
  const isChange = model.seen.includes(message.type) && model.state !== 'idle'
  const next = {
    ...model,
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

function onKey(model: TvModel, key: string, now: number): Step {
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
  return {
    model: withCountdown({ ...model, state, position, duration }, now),
  }
}
