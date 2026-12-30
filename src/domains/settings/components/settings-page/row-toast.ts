/**
 * What a row had before it changed, and the toast that offers it back.
 *
 * @module domains/settings/components/settings-page/row-toast
 */
import { clientText } from '@shared/i18n/translate/client'
import { getStoredPath } from '@settings/components/setting-row/audio-rows'
import { toastChange } from '@settings/utils/change-toast'
import { readSetting, writeSetting } from '@settings/utils/settings-store'

export interface RowSnapshot {
  path: string
  value: unknown
}

/** Call before the row writes. */
export const captureRow = (row: HTMLElement): RowSnapshot => {
  const path = getStoredPath(row.dataset.setting ?? '')
  return { path, value: readSetting(path) }
}

/**
 * Says the row was kept. Undo stores the earlier value, which redraws the
 * page and reaches the account like any other change.
 */
export const toastRow = (
  row: HTMLElement,
  { path, value }: RowSnapshot,
  title = clientText('Saved')
): void =>
  toastChange({
    id: `setting:${row.dataset.setting}`,
    title,
    detail: row.querySelector('[id$="-label"]')?.textContent?.trim(),
    undo: () => {
      writeSetting(path, value)
      window.applySettings?.()
    },
  })
