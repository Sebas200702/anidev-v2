/**
 * What the TV shows between one work and the next. The sender takes a while to
 * open it, and until then the old one would stay on screen.
 *
 * @module domains/player/cast/tv-screen/changing
 */
import type { TvNextDetail } from '@player/cast/protocol'
import { SONG_OVER_MS } from './constants'
import type { TvCommand, TvModel } from './types'

type Step = { model: TvModel; command?: TvCommand }

/** A sender that never answers must not leave the TV waiting. */
const LIMIT_MS = 60_000

const opening = (model: TvModel, command: TvCommand) => {
  if (command.type === 'next') return model.episode?.next ?? model.track?.next
  const title = model.chapter?.nextTitle
  const isQueued = command.type === 'page' && command.to === 'chapter' && title
  return isQueued
    ? { title, artworkUrl: undefined, detail: undefined }
    : undefined
}

const waitingFor = (
  next: { title: string; artworkUrl?: string; detail?: TvNextDetail },
  now: number
) => ({
  to: 'item' as const,
  title: next.title,
  coverUrl: next.artworkUrl,
  detail: next.detail,
  until: now + LIMIT_MS,
})

/** The next one plays by itself: once its count is over, it is on its way. */
const due = (model: TvModel, now: number): TvModel => {
  const next = model.episode?.next ?? model.track?.next
  const { isOver, nextAt } = model
  if (!isOver || !next || next.ask || nextAt === undefined || now < nextAt)
    return model
  const switching = waitingFor(next, now)
  return { ...model, switching, nextAt: undefined, isNextDone: true }
}

/** The media is over: it stays at its end, and the count of the wait runs. */
export const finished = (model: TvModel, now: number): TvModel => {
  const next = model.episode?.next ?? model.track?.next
  const isOffered = model.nextAt !== undefined || !model.isNextDone
  const nextAt = next && isOffered ? now + (next.wait ?? 0) * 1000 : undefined
  const position = model.duration
  const done = { ...model, isOver: true, state: 'idle' as const }
  return due({ ...done, position, nextAt }, now)
}

/** Puts up the next title as soon as the remote asks for it. */
export const withChanging = (
  before: TvModel,
  step: Step,
  now: number
): Step => {
  const next = step.command && opening(before, step.command)
  if (!next) return step
  const switching = waitingFor(next, now)
  return { ...step, model: { ...step.model, switching } }
}

/** A count or a change the sender never answered leaves the screen. */
export const expire = (current: TvModel, now: number): TvModel => {
  const model = due(current, now)
  const { state, nextAt, switching } = model
  if (switching?.until !== undefined && now > switching.until)
    return { ...model, switching: undefined }
  const next = model.episode?.next ?? model.track?.next
  const isLate = nextAt !== undefined && now > nextAt + SONG_OVER_MS
  return isLate && state === 'idle' && !next?.ask
    ? { ...model, nextAt: undefined }
    : model
}
