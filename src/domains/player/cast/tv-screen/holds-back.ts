/**
 * What Back does on the TV. Left alone, the Cast device takes the press and
 * closes the whole app, so it is held while there is something to close and
 * while something plays, where it asks first.
 *
 * @module domains/player/cast/tv-screen/holds-back
 */
import { aimAt } from './aim'
import { BACK_KEYS } from './constants'
import type { TvCommand, TvModel } from './types'

/** A bar, a mark, a card or a screen that Back closes. */
const isOpen = (model: TvModel, now: number) =>
  aimAt(model, now) !== undefined ||
  model.nextAt !== undefined ||
  model.infoUntil > now ||
  Boolean(model.isEndShown || model.chapter?.problem) ||
  Boolean(model.chapter && model.isZoomed)

const isOnScreen = ({ state, chapter }: TvModel) =>
  state !== 'idle' || chapter !== undefined

export const holdsBack = (model: TvModel, now: number): boolean =>
  Boolean(model.isLeaving) || isOpen(model, now) || isOnScreen(model)

/** @returns `undefined` for a key the leave question has no part in */
export const onLeaveKey = (
  model: TvModel,
  key: string,
  now: number
): { model: TvModel; command?: TvCommand } | undefined => {
  const isBack = BACK_KEYS.includes(key)
  if (model.isLeaving) {
    if (key === 'Enter') return { model, command: { type: 'stop' } }
    return { model: isBack ? { ...model, isLeaving: false } : model }
  }
  if (!isBack || isOpen(model, now) || !isOnScreen(model)) return undefined
  return { model: { ...model, isLeaving: true } }
}
