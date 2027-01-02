/**
 * Where the viewer is about to jump. The arrows only move this mark: the video
 * loads once, when OK confirms it.
 *
 * @module domains/player/cast/tv-screen/aim
 */
import { AIM_MS, BACK_KEYS, SEEK_STEP } from './constants'
import type { TvCommand, TvModel } from './types'

const CANCEL_KEYS = [...BACK_KEYS, 'ArrowUp', 'ArrowDown']

const STEPS: Record<string, number> = {
  ArrowLeft: -SEEK_STEP,
  ArrowRight: SEEK_STEP,
}

/** The mark on screen at `now`, if the viewer is still choosing. */
export const aimAt = ({ aim }: TvModel, now: number) =>
  aim && now < aim.until ? aim.to : undefined

/** @returns `undefined` for a key that has nothing to do with the mark */
export const onAimKey = (
  model: TvModel,
  key: string,
  now: number
): { model: TvModel; command?: TvCommand } | undefined => {
  const at = aimAt(model, now)
  const step = STEPS[key]
  if (step !== undefined) {
    const moved = (at ?? model.position) + step
    const to = Math.min(Math.max(moved, 0), model.duration || moved)
    return { model: { ...model, aim: { to, until: now + AIM_MS } } }
  }
  if (at === undefined) return undefined
  const done = { ...model, aim: undefined }
  // Up, down and Back close the bar with the mark: the video goes on.
  if (CANCEL_KEYS.includes(key)) return { model: { ...done, infoUntil: 0 } }
  if (key !== 'Enter') return undefined
  return {
    model: { ...done, position: at },
    command: { type: 'seek', to: at },
  }
}
