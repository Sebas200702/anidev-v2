/**
 * Sends the settings of this browser to the signed-in account.
 *
 * @module domains/settings/utils/account-sync/util
 * @remarks
 * Nothing has to announce a change: what is stored is compared with what the
 * account last had. It is sent a moment after a change of the settings page
 * and when the page is hidden, which covers the player's own menus.
 */
import {
  ACCOUNT_ELEMENT_ID,
  APPEARANCE_KEY,
  SETTINGS_GROUPS,
  SETTINGS_KEYS,
  SYNCED_KEY,
} from '@settings/constants'
import type { AccountSettings } from '@settings/schemas'
import { readGroup } from '@settings/utils/settings-store'
import { readCachedShell } from '@utils/client-session'
import { isRealUser } from '@utils/client-session/real-user'
import { isAccountSyncOn } from '@settings/utils/sync-mode'

const DEBOUNCE_MS = 1500

interface Account {
  userId: string
  hasLook: boolean
  settings: AccountSettings | null
}

const getAccount = (): Account | undefined => {
  // Preferences of a guest session stay on the device and never sync.
  const shellUser = readCachedShell()?.user
  if (shellUser && !isRealUser(shellUser)) return undefined
  const element = document.getElementById(ACCOUNT_ELEMENT_ID)
  return element
    ? (JSON.parse(element.textContent ?? 'null') ?? undefined)
    : undefined
}

/** Same text the boot script compares with. */
export const takeSnapshot = (): string =>
  JSON.stringify(
    Object.fromEntries(
      SETTINGS_GROUPS.filter((group) =>
        localStorage.getItem(SETTINGS_KEYS[group])
      ).map((group) => [group, readGroup(group)])
    )
  )

const patch = (userId: string, body: string) =>
  fetch(`/api/user/${userId}/preferences`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body,
    keepalive: true,
  })

const send = async () => {
  const account = getAccount()
  if (!account || !isAccountSyncOn()) return
  const snapshot = takeSnapshot()
  if (snapshot === (localStorage.getItem(SYNCED_KEY) ?? '{}')) return
  const response = await patch(account.userId, `{"settings":${snapshot}}`)
  if (response.ok) localStorage.setItem(SYNCED_KEY, snapshot)
}

/** A look chosen before signing up goes to an account that has none. */
const sendLook = async () => {
  const account = getAccount()
  const look = localStorage.getItem(APPEARANCE_KEY)
  if (!account || account.hasLook || !look) return
  // It also stays here, for when the visitor signs out.
  await patch(account.userId, `{"appearance":${look}}`)
}

const attempt = (task: () => Promise<void>) =>
  // Offline or blocked storage: the next change tries again.
  void task().catch(() => {})

/** Sends what is pending now; for an account that arrived after the page. */
export const syncAccountNow = (): void => {
  attempt(send)
  attempt(sendLook)
}

/** Starts the sync on a page of a signed-in user; does nothing otherwise. */
export const startAccountSync = (): void => {
  let timer: number | undefined
  const schedule = () => {
    window.clearTimeout(timer)
    timer = window.setTimeout(() => attempt(send), DEBOUNCE_MS)
  }
  window.addEventListener('storage', (event) => {
    if (Object.values<string | null>(SETTINGS_KEYS).includes(event.key))
      schedule()
  })
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') attempt(send)
  })
  syncAccountNow()
}
