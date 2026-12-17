/**
 * Client controller of `DataPanel`.
 *
 * @module domains/settings/components/data-panel/script
 */
import { announce } from '@settings/components/settings-page/script'
import {
  SETTINGS_GROUPS,
  SETTINGS_KEYS,
  SYNC_MODE_KEY,
} from '@settings/constants'
import { MAX_SETTINGS_BYTES } from '@shared/schemas/constants'
import { takeSnapshot } from '@settings/utils/account-sync'
import { confirmPress } from '@settings/utils/confirm-button'
import { isRecord } from '@settings/utils/settings-store'
import { removeStored } from '@settings/utils/stored-keys'

const FILE_NAME = 'anidev-preferences.json'
/** Language chosen in one anime or one manga. */
const TITLE_PREFIXES = [
  'anidev:player:episode-language:',
  'anidev:manga:language:',
]

const tellGroups = () => {
  for (const key of Object.values(SETTINGS_KEYS)) {
    window.dispatchEvent(new StorageEvent('storage', { key }))
  }
}

const exportFile = () => {
  const url = URL.createObjectURL(
    new Blob([takeSnapshot()], { type: 'application/json' })
  )
  const link = document.createElement('a')
  link.href = url
  link.download = FILE_NAME
  link.click()
  URL.revokeObjectURL(url)
}

const importFile = async (file: File): Promise<boolean> => {
  if (file.size > MAX_SETTINGS_BYTES) return false
  try {
    const settings: unknown = JSON.parse(await file.text())
    if (!isRecord(settings)) return false
    const groups = SETTINGS_GROUPS.filter((group) => isRecord(settings[group]))
    for (const group of groups) {
      localStorage.setItem(
        SETTINGS_KEYS[group],
        JSON.stringify(settings[group])
      )
    }
    tellGroups()
    return groups.length > 0
  } catch {
    return false
  }
}

const reset = (what: string | undefined) => {
  if (what === 'titles') {
    removeStored((key) =>
      TITLE_PREFIXES.some((prefix) => key.startsWith(prefix))
    )
    return
  }
  // Empty and not missing: an account has to learn about it too.
  for (const key of Object.values(SETTINGS_KEYS))
    localStorage.setItem(key, '{}')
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
      if (sync.checked) localStorage.removeItem(SYNC_MODE_KEY)
      else localStorage.setItem(SYNC_MODE_KEY, 'off')
      tellGroups()
      announce('Saved')
      return
    }
    const file = input.files?.[0]
    input.value = ''
    if (!file) return
    announce(
      (await importFile(file))
        ? 'Preferences imported'
        : 'That file does not work'
    )
  }

  const onClick = (event: MouseEvent) => {
    const target = event.target as Element
    if (target.closest('[data-data-export]')) exportFile()
    const button = target.closest<HTMLButtonElement>('[data-data-reset]')
    if (!button || !confirmPress(button)) return
    reset(button.dataset.dataReset)
    announce('Back to default')
  }

  root.addEventListener('change', (event) => void onChange(event), { signal })
  root.addEventListener('click', onClick, { signal })
  return () => controller.abort()
}
