/**
 * Client controller of `PrivacyPanel`.
 *
 * @module domains/settings/components/privacy-panel/script
 */
import { LOCAL_PROGRESS_KEY } from '@player/constants'
import {
  PROGRESS_META_PREFIX,
  PROGRESS_STORAGE_PREFIX,
} from '@player/engines/manga/constants'
import {
  currentScopedKey,
  isLegacyKey,
  scopedKeyPrefix,
} from '@player/utils/storage-scope'
import { announce } from '@settings/components/settings-page/script'
import { ACCOUNT_ELEMENT_ID } from '@settings/constants'
import { confirmPress } from '@settings/utils/confirm-button'
import { removeStored } from '@settings/utils/stored-keys'
import { readCachedShell } from '@utils/client-session'

const clearStored = async (url: string) => {
  const response = await fetch(url, { method: 'DELETE' })
  if (!response.ok) throw new Error('Not cleared')
}

const clearEpisodes = async () => {
  // A guest session keeps its progress on the server too.
  const hasServerSession =
    document.getElementById(ACCOUNT_ELEMENT_ID) !== null ||
    readCachedShell()?.user != null
  if (hasServerSession) await clearStored('/api/user/watch-progress')
  // Only this account's history (and the unowned legacy copy), never another's.
  localStorage.removeItem(currentScopedKey(LOCAL_PROGRESS_KEY))
  localStorage.removeItem(LOCAL_PROGRESS_KEY)
}

const isOwnChapterKey = (key: string): boolean =>
  [PROGRESS_STORAGE_PREFIX, PROGRESS_META_PREFIX].some(
    (base) => key.startsWith(scopedKeyPrefix(base)) || isLegacyKey(key, base)
  )

const CLEAR: Record<string, () => void | Promise<void>> = {
  episodes: clearEpisodes,
  chapters: () => removeStored(isOwnChapterKey),
  searches: () => clearStored('/api/search-history'),
}

/**
 * Wires the panel.
 *
 * @returns A disposer, or `undefined` on any other page
 */
export const initPrivacyPanel = (): (() => void) | undefined => {
  const root = document.querySelector<HTMLElement>('[data-privacy-panel]')
  if (!root) return
  const controller = new AbortController()

  const onClick = async (event: MouseEvent) => {
    const button = (event.target as Element).closest<HTMLButtonElement>(
      '[data-privacy-clear]'
    )
    if (!button || !confirmPress(button)) return
    button.disabled = true
    try {
      await CLEAR[button.dataset.privacyClear ?? '']?.()
      announce('Cleared')
    } catch {
      button.disabled = false
      announce('Could not clear it. Try again')
    }
  }

  root.addEventListener('click', (event) => void onClick(event), {
    signal: controller.signal,
  })
  return () => controller.abort()
}
