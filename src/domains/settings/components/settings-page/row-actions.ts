/**
 * The buttons of a row: move, step and back to default, each undoable.
 *
 * @module domains/settings/components/settings-page/row-actions
 */
import { clientText } from '@shared/i18n/translate/client'
import { moveOrder } from '@settings/components/setting-row/order'
import { resetRow, storeRow } from '@settings/components/setting-row/script'
import { captureRow, toastRow } from './row-toast'

const moveItem = (row: HTMLElement, move: HTMLElement, draw: () => void) => {
  const key = move.closest<HTMLElement>('[data-order-key]')?.dataset.orderKey
  const delta = Number(move.dataset.settingMove)
  if (!key) return
  const before = captureRow(row)
  moveOrder(row, key, delta)
  draw()
  toastRow(row, before)
  // The item changed places; keep the focus on its button, or the other
  // one when it reached an end.
  const item = row.querySelector<HTMLElement>(`[data-order-key="${key}"]`)
  const buttons = [
    ...(item?.querySelectorAll<HTMLButtonElement>('[data-setting-move]') ?? []),
  ]
  const same = buttons.find(
    (button) => Number(button.dataset.settingMove) === delta
  )
  ;(same && !same.disabled
    ? same
    : buttons.find((button) => !button.disabled)
  )?.focus()
}

const stepValue = (row: HTMLElement, step: HTMLElement, draw: () => void) => {
  const input = row.querySelector<HTMLInputElement>('[type=range]')
  if (!input) return
  const before = captureRow(row)
  input.stepUp(Number(step.dataset.settingStep))
  storeRow(row, input)
  draw()
  toastRow(row, before)
}

const backToDefault = (row: HTMLElement, draw: () => void) => {
  const before = captureRow(row)
  resetRow(row)
  draw()
  toastRow(row, before, clientText('Back to default'))
  // The button just went away.
  row.querySelector<HTMLElement>('input, select')?.focus()
}

export const clickRow = (
  row: HTMLElement,
  target: Element,
  draw: () => void
) => {
  const step = target.closest<HTMLElement>('[data-setting-step]')
  const move = target.closest<HTMLElement>('[data-setting-move]')
  if (move) moveItem(row, move, draw)
  else if (step) stepValue(row, step, draw)
  else if (target.closest('[data-setting-reset]')) backToDefault(row, draw)
}
