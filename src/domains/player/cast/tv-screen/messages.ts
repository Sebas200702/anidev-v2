/**
 * What a message of the sender does to the model.
 *
 * @module domains/player/cast/tv-screen/messages
 */
import type { SenderMessage, TvEpisode } from '@player/cast/protocol'
import { INFO_MS, INTRO_MS, SAY_MS, TOAST_MS, TOAST_TITLES } from './constants'
import type { TvModel } from './types'

const isSame = (a: unknown, b: unknown) =>
  JSON.stringify(a) === JSON.stringify(b)

/** Identity of an episode: its facts arrive in steps and on every reload. */
export const episodeKey = (episode: TvEpisode | undefined) =>
  episode && `${episode.artworkUrl} ${episode.episodeNumber}`

/** Restarts the wait before the paused details, while paused. */
export const stir = (model: TvModel, now: number): TvModel =>
  model.quietSince === undefined ? model : { ...model, quietSince: now }

/** What the TV says itself. */
export const withSaid = (
  model: TvModel,
  { title, origin, now }: { title: string; origin: string; now: number }
): TvModel => ({ ...model, toast: { title, origin, until: now + SAY_MS } })

export function onMessage(
  model: TvModel,
  message: SenderMessage,
  now: number
): TvModel {
  // For when the sender is gone: nothing of it is on screen.
  if (message.type === 'queue') return model
  const fresh = { nextAt: undefined, isNextDone: false, isEndShown: false }
  const only = { episode: undefined, track: undefined, chapter: undefined }
  if (message.type === 'episode') {
    const { episode } = message
    if (episodeKey(episode) === episodeKey(model.episode))
      return { ...model, ...only, episode }
    return { ...model, ...only, ...fresh, episode }
  }
  if (message.type === 'track') {
    const { track } = message
    const isSame = model.track?.title === track.title
    const shown = {
      ...fresh,
      infoUntil: now + INFO_MS,
      introUntil: now + INTRO_MS,
    }
    const next = { ...model, ...only, ...(isSame ? {} : shown), track }
    return { ...next, idleSince: undefined }
  }
  if (message.type === 'chapter') {
    const { chapter } = message
    const isSame =
      model.chapter?.number === chapter.number &&
      model.chapter?.page === chapter.page
    const turned = { ...model, ...only, ...(isSame ? {} : fresh), chapter }
    const isOpening = model.switching?.to === 'item'
    const switching = isOpening ? undefined : model.switching
    return { ...turned, isTurning: false, switching }
  }
  if (message.type === 'notice') {
    const toast = { title: message.title, until: now + TOAST_MS }
    return { ...stir(model, now), toast }
  }
  if (message.type === 'switching') {
    const { isOn, to } = message
    return { ...model, switching: isOn && to ? { to } : undefined }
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
