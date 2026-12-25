/**
 * Client controller of `SettingsPage`.
 *
 * @module domains/settings/components/settings-page/script
 */
import { drawRow, storeRow } from '@settings/components/setting-row/script'
import { migrateLegacyNormalize } from '@player/services/persistence'
import { drawPreview } from '@settings/components/settings-preview/script'
import { clickRow } from './row-actions'
import { captureRow, type RowSnapshot, toastRow } from './row-toast'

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

  // What each row had before the change being made.
  const earlier = new Map<HTMLElement, RowSnapshot>()

  const onInput = (event: Event) => {
    const row = findRow(event.target)
    if (!row) return
    if (!earlier.has(row)) earlier.set(row, captureRow(row))
    storeRow(row, event.target as HTMLInputElement)
    draw()
  }

  const onClick = (event: MouseEvent) => {
    const target = event.target as Element
    const row = findRow(target)
    if (row) clickRow(row, target, draw)
  }

  root.addEventListener('input', onInput, { signal })
  root.addEventListener(
    'change',
    (event) => {
      const row = findRow(event.target)
      const before = row && earlier.get(row)
      if (!row || !before) return
      earlier.delete(row)
      toastRow(row, before)
    },
    { signal }
  )
  root.addEventListener('click', onClick, { signal })
  // Another tab, or the player's own menus.
  window.addEventListener('storage', draw, { signal })
  draw()
  return () => controller.abort()
}
