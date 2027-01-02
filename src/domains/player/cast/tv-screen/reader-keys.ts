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

const SCROLLS: Record<string, 'up' | 'down'> = {
  ArrowUp: 'up',
  ArrowDown: 'down',
}

export function onReaderKey(model: TvModel, key: string, now: number): Step {
  const chapter = model.chapter!
  // The TV answers at once: the page itself takes a moment to come back.
  const turn = (to: PageTurn, isTurning = false): Step => ({
    model: isTurning ? { ...model, isTurning } : model,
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
  const scroll = SCROLLS[key]
  if ((chapter.isVertical || model.isZoomed) && scroll)
    return { model, command: { type: 'scroll', to: scroll } }
  const last = chapter.page + (chapter.isDouble && chapter.spreadUrl ? 1 : 0)
  if (key === forward)
    return chapter.total > 0 && last >= chapter.total
      ? { model: { ...model, isEndShown: true } }
      : turn('next', chapter.total > 0)
  if (key === back) return turn('previous', chapter.page > 1)
  if (TOGGLE_KEYS.includes(key)) {
    const isZoomed = !model.isZoomed
    return { model: { ...model, isZoomed, infoUntil: now + INFO_MS } }
  }
  if (isBack && model.isZoomed) return { model: { ...model, isZoomed: false } }
  return isBack ? { model: { ...model, infoUntil: 0 } } : { model }
}
