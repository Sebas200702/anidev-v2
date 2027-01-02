/**
 * Remote keys while a manga chapter is on the TV. The reader lives on the
 * sender, so a page turn is asked of it.
 *
 * @module domains/player/cast/tv-screen/reader-keys
 */
import type { PageTurn } from '@player/cast/protocol'
import { BACK_KEYS, INFO_MS, TOGGLE_KEYS } from './constants'
import type { TvCommand, TvModel } from './types'

type Step = { model: TvModel; command?: TvCommand }

export function onReaderKey(model: TvModel, key: string, now: number): Step {
  const chapter = model.chapter!
  const turn = (to: PageTurn): Step => ({
    model,
    command: { type: 'page', to },
  })
  const forward = chapter.isRtl ? 'ArrowLeft' : 'ArrowRight'
  const back = chapter.isRtl ? 'ArrowRight' : 'ArrowLeft'
  const isBack = BACK_KEYS.includes(key)
  const stop: Step = { model, command: { type: 'stop' } }
  if (chapter.problem) return isBack ? stop : { model }
  if (model.isEndShown) {
    const isLatest =
      chapter.nextNumber === undefined && chapter.nextTitle === undefined
    const closed: Step = { model: { ...model, isEndShown: false } }
    const isOk = TOGGLE_KEYS.includes(key)
    if (isBack) return isLatest ? stop : closed
    if (key === back || (isLatest && isOk)) return closed
    return isOk || key === forward ? turn('chapter') : { model }
  }
  if (key === forward)
    return chapter.total > 0 && chapter.page >= chapter.total
      ? { model: { ...model, isEndShown: true } }
      : turn('next')
  if (key === back) return turn('previous')
  if (TOGGLE_KEYS.includes(key))
    return {
      model: { ...model, infoUntil: now < model.infoUntil ? 0 : now + INFO_MS },
    }
  return isBack ? { model: { ...model, infoUntil: 0 } } : { model }
}
