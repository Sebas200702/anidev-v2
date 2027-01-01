/**
 * Shows and saves the preferences of the TV page.
 *
 * @module domains/tv/settings/script
 */
import {
  isSameSetting,
  readSetting,
  writeSetting,
} from '@settings/utils/settings-store'

const draw = (row: HTMLElement): void => {
  const stored =
    readSetting(row.dataset.tvSetting ?? '') ??
    JSON.parse(row.dataset.fallback ?? 'null')
  for (const option of row.querySelectorAll<HTMLElement>('[role="radio"]'))
    option.setAttribute(
      'aria-checked',
      String(isSameSetting(JSON.parse(option.dataset.value ?? 'null'), stored))
    )
}

/** @returns A disposer */
export const bindTvSettings = (): (() => void) => {
  const rows = [...document.querySelectorAll<HTMLElement>('[data-tv-setting]')]
  const drawAll = () => {
    for (const row of rows) draw(row)
  }
  const onClick = ({ target }: Event) => {
    const option = (target as Element).closest<HTMLElement>('[data-value]')
    const path =
      option?.closest<HTMLElement>('[data-tv-setting]')?.dataset.tvSetting
    if (!option || !path) return
    writeSetting(path, JSON.parse(option.dataset.value ?? 'null'))
  }
  drawAll()
  document.addEventListener('click', onClick)
  // Saving says so too, and the account may bring its own later.
  window.addEventListener('storage', drawAll)
  return () => {
    document.removeEventListener('click', onClick)
    window.removeEventListener('storage', drawAll)
  }
}
