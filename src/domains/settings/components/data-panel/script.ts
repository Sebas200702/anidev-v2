/**
 * Client controller of `DataPanel`.
 *
 * @module domains/settings/components/data-panel/script
 */
import { clientText } from '@shared/i18n/translate/client'
import { confirmAction } from '@components/confirm'
import { SYNC_MODE_KEY } from '@settings/constants'
import { takeSnapshot } from '@settings/utils/account-sync'
import { toastChange, toastFailure } from '@settings/utils/change-toast'
import { askAndReset } from './reset'
import { readFile, tellGroups, writeGroups } from './storage'

const FILE_NAME = 'anidev-preferences.json'

const exportFile = () => {
  try {
    const url = URL.createObjectURL(
      new Blob([takeSnapshot()], { type: 'application/json' })
    )
    const link = document.createElement('a')
    link.href = url
    link.download = FILE_NAME
    link.click()
    URL.revokeObjectURL(url)
    toastChange({ id: 'export', title: clientText('Preferences exported') })
  } catch {
    toastFailure('export', clientText('Could not export your preferences'))
  }
}

const importFile = async (file: File, anchor: HTMLElement) => {
  const groups = await readFile(file)
  if (groups.length === 0) {
    return toastFailure('import', clientText('That file does not work'))
  }
  const answer = await confirmAction({
    anchor,
    title: clientText('Import preferences?'),
    body: clientText(
      'The settings in this file replace the ones you have now.'
    ),
    confirmLabel: clientText('Import'),
    tone: 'default',
  })
  if (!answer) return
  try {
    const undo = writeGroups(groups)
    toastChange({
      id: 'import',
      title: clientText('Preferences imported'),
      undo,
    })
  } catch {
    toastFailure('import', clientText('Could not import your preferences'))
  }
}

const setSync = (isOn: boolean) => {
  if (isOn) localStorage.removeItem(SYNC_MODE_KEY)
  else localStorage.setItem(SYNC_MODE_KEY, 'off')
  const input = document.querySelector<HTMLInputElement>(
    '[data-data-panel] [name=sync]'
  )
  if (input) input.checked = isOn
  tellGroups()
}

/**
 * Wires the panel.
 *
 * @returns A disposer, or `undefined` on any other page
 */
export const initDataPanel = (): (() => void) | undefined => {
  const root = document.querySelector<HTMLElement>('[data-data-panel]')
  if (!root) return
  const controller = new AbortController()
  const { signal } = controller
  const sync = root.querySelector<HTMLInputElement>('[name=sync]')
  if (sync) sync.checked = localStorage.getItem(SYNC_MODE_KEY) !== 'off'

  const onChange = async (event: Event) => {
    const input = event.target as HTMLInputElement
    if (input === sync) {
      const wasOn = localStorage.getItem(SYNC_MODE_KEY) !== 'off'
      setSync(sync.checked)
      toastChange({
        id: 'setting:sync',
        title: clientText('Saved'),
        detail: clientText('The same on all my devices'),
        undo: () => setSync(wasOn),
      })
      return
    }
    const file = input.files?.[0]
    input.value = ''
    if (file) await importFile(file, input.closest('label') ?? input)
  }

  const onClick = (event: MouseEvent) => {
    const target = event.target as Element
    if (target.closest('[data-data-export]')) exportFile()
    const button = target.closest<HTMLButtonElement>('[data-data-reset]')
    if (button) void askAndReset(button)
  }

  root.addEventListener('change', (event) => void onChange(event), { signal })
  root.addEventListener('click', onClick, { signal })
  return () => controller.abort()
}
