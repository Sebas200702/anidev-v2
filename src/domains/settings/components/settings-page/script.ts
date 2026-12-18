/**
 * Client controller of `SettingsPage`.
 *
 * @module domains/settings/components/settings-page/script
 */
import {
  drawRow,
  resetRow,
  storeRow,
} from '@settings/components/setting-row/script'
import { moveOrder } from '@settings/components/setting-row/order'
import { migrateLegacyNormalize } from '@player/services/persistence'
import { drawPreview } from '@settings/components/settings-preview/script'

const SAVED_MS = 1400
let timer: number | undefined

/** Says for a moment that something was done. */
export const announce = (text: string) => {
  const status = document.querySelector<HTMLElement>('[data-settings-saved]')
  const label = status?.querySelector('[data-settings-saved-text]')
  if (!status || !label) return
  label.textContent = text
  status.dataset.on = ''
  window.clearTimeout(timer)
  timer = window.setTimeout(() => delete status.dataset.on, SAVED_MS)
}

const findRow = (target: EventTarget | null) =>
  (target as Element | null)?.closest<HTMLElement>('[data-setting]') ??
  undefined

/**
 * Wires the rows and the preview.
 *
 * @returns A disposer, or `undefined` on any other page
 */
export const initSettingsPage = (): (() => void) | undefined => {
  const root = document.querySelector<HTMLElement>('[data-settings-page]')
  if (!root) return
  const controller = new AbortController()
  const { signal } = controller
  migrateLegacyNormalize()

  const draw = () => {
    for (const row of root.querySelectorAll<HTMLElement>('[data-setting]')) {
      drawRow(row)
    }
    window.applySettings?.()
    drawPreview()
  }

  const onInput = (event: Event) => {
    const row = findRow(event.target)
    if (!row) return
    storeRow(row, event.target as HTMLInputElement)
    draw()
  }

  const onClick = (event: MouseEvent) => {
    const target = event.target as Element
    const row = findRow(target)
    if (!row) return
    const step = target.closest<HTMLElement>('[data-setting-step]')
    const move = target.closest<HTMLElement>('[data-setting-move]')
    if (move) {
      const key =
        move.closest<HTMLElement>('[data-order-key]')?.dataset.orderKey
      const delta = Number(move.dataset.settingMove)
      if (!key) return
      moveOrder(row, key, delta)
      draw()
      announce('Saved')
      // The item changed places; keep the focus on its button, or the other
      // one when it reached an end.
      const item = row.querySelector<HTMLElement>(`[data-order-key="${key}"]`)
      const buttons = [
        ...(item?.querySelectorAll<HTMLButtonElement>('[data-setting-move]') ??
          []),
      ]
      const same = buttons.find(
        (button) => Number(button.dataset.settingMove) === delta
      )
      ;(same && !same.disabled
        ? same
        : buttons.find((button) => !button.disabled)
      )?.focus()
    } else if (step) {
      const input = row.querySelector<HTMLInputElement>('[type=range]')
      if (!input) return
      input.stepUp(Number(step.dataset.settingStep))
      storeRow(row, input)
      draw()
      announce('Saved')
    } else if (target.closest('[data-setting-reset]')) {
      resetRow(row)
      draw()
      announce('Back to default')
      // The button just went away.
      row.querySelector<HTMLElement>('input, select')?.focus()
    }
  }

  root.addEventListener('input', onInput, { signal })
  root.addEventListener(
    'change',
    (event) => {
      if (findRow(event.target)) announce('Saved')
    },
    { signal }
  )
  root.addEventListener('click', onClick, { signal })
  // Another tab, or the player's own menus.
  window.addEventListener('storage', draw, { signal })
  draw()
  return () => controller.abort()
}
