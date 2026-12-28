/**
 * Client controller of `PrivacyPanel`.
 *
 * @module domains/settings/components/privacy-panel/script
 */
import { clientText } from '@shared/i18n/translate/client'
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
import { confirmAction } from '@components/confirm'
import { toast } from '@components/toaster'
import { ACCOUNT_ELEMENT_ID } from '@settings/constants'
import { toastFailure } from '@settings/utils/change-toast'
import { removeStored } from '@settings/utils/stored-keys'
import { readCachedShell } from '@utils/client-session'

const clearStored = async (url: string) => {
  const response = await fetch(url, { method: 'DELETE' })
  if (!response.ok) throw new Error('Not cleared')
}

// A guest session keeps its progress on the server too.
const hasServerSession = () =>
  document.getElementById(ACCOUNT_ELEMENT_ID) !== null ||
  readCachedShell()?.user != null

const clearEpisodes = async () => {
  if (hasServerSession()) await clearStored('/api/user/watch-progress')
  // Only this account's history (and the unowned legacy copy), never another's.
  localStorage.removeItem(currentScopedKey(LOCAL_PROGRESS_KEY))
  localStorage.removeItem(LOCAL_PROGRESS_KEY)
}

const isOwnChapterKey = (key: string): boolean =>
  [PROGRESS_STORAGE_PREFIX, PROGRESS_META_PREFIX].some(
    (base) => key.startsWith(scopedKeyPrefix(base)) || isLegacyKey(key, base)
  )

const KINDS = {
  episodes: {
    clear: clearEpisodes,
    done: 'Episode progress cleared',
    ask: () => ({
      title: clientText('Clear episode progress?'),
      body: hasServerSession()
        ? clientText(
            'Where you stopped in every episode is removed from this device and your account. This cannot be undone.'
          )
        : clientText(
            'Where you stopped in every episode is removed from this browser. This cannot be undone.'
          ),
      tone: 'danger' as const,
    }),
  },
  chapters: {
    clear: () => removeStored(isOwnChapterKey),
    done: 'Chapter progress cleared',
    // Only this browser is cleared; an account keeps its own copy.
    ask: () =>
      hasServerSession()
        ? {
            title: clientText('Clear chapter progress?'),
            body: clientText(
              'Where you stopped in each chapter is removed from this browser. Progress saved in your account stays.'
            ),
            tone: 'default' as const,
          }
        : {
            title: clientText('Clear chapter progress?'),
            body: clientText(
              'Where you stopped in each chapter is removed from this browser. This cannot be undone.'
            ),
            tone: 'danger' as const,
          },
  },
  searches: {
    clear: () => clearStored('/api/search-history'),
    done: 'Searches cleared',
    ask: () => ({
      title: clientText('Clear your searches?'),
      body: clientText(
        'Your recent searches are removed from your account. This cannot be undone.'
      ),
      tone: 'danger' as const,
    }),
  },
}

const clear = async (button: HTMLButtonElement) => {
  const id = button.dataset.privacyClear as keyof typeof KINDS
  button.disabled = true
  try {
    await KINDS[id].clear()
    toast({
      id: `clear:${id}`,
      kind: 'success',
      title: clientText(KINDS[id].done),
    })
  } catch {
    button.disabled = false
    toastFailure(`clear:${id}`, clientText('Could not clear it'), {
      retry: () => clear(button),
    })
  }
}

const askAndClear = async (button: HTMLButtonElement) => {
  const id = button.dataset.privacyClear as keyof typeof KINDS
  const answer = await confirmAction({
    ...KINDS[id].ask(),
    anchor: button,
    confirmLabel: clientText('Clear'),
  })
  if (answer) await clear(button)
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

  const onClick = (event: MouseEvent) => {
    const button = (event.target as Element).closest<HTMLButtonElement>(
      '[data-privacy-clear]'
    )
    if (button) void askAndClear(button)
  }

  root.addEventListener('click', onClick, { signal: controller.signal })
  return () => controller.abort()
}
