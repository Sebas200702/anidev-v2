/**
 * Sends the settings of this browser to the signed-in account.
 *
 * @module domains/settings/utils/account-sync/util
 * @remarks
 * Nothing has to announce a change: what is stored is compared with what the
 * account last had. It is sent a moment after a change of the settings page
 * and when the page is hidden, which covers the player's own menus.
 */
import { clientText } from '@shared/i18n/translate/client'
import {
  ACCOUNT_ELEMENT_ID,
  APPEARANCE_KEY,
  SETTINGS_GROUPS,
  SETTINGS_KEYS,
  SYNCED_KEY,
} from '@settings/constants'
import { dismissToast } from '@components/toaster'
import type { AccountSettings } from '@settings/schemas'
import { dismissChangeToasts, toastFailure } from '@settings/utils/change-toast'
import { readGroup } from '@settings/utils/settings-store'
import { readCachedShell } from '@utils/client-session'
import { isRealUser } from '@utils/client-session/real-user'
import { isAccountSyncOn } from '@settings/utils/sync-mode'

const DEBOUNCE_MS = 1500
/** One toast, however many calls fail. */
const FAILURE_ID = 'settings-sync'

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

/** What was said to be saved only reached this device. */
const warnUnsynced = () => {
  dismissChangeToasts()
  toastFailure(FAILURE_ID, clientText('Saved on this device only'), {
    detail: clientText('Your account did not get the change'),
    retry: () => syncAccountNow(),
  })
}

/** An account that has not filled its profile in. */
const hasNoProfile = async (response: Response | undefined) =>
  response?.status === 404 &&
  (await response.json().catch(() => null))?.code === 'USER_NOT_FOUND'

/** @returns Whether the account took it */
const push = async (userId: string, body: string): Promise<boolean> => {
  const response = await patch(userId, body).catch(() => undefined)
  if (response?.ok) return true
  // No profile yet: nothing to sync to, and the change stays pending.
  if (await hasNoProfile(response)) dismissToast(FAILURE_ID)
  else warnUnsynced()
  return false
}

const send = async () => {
  const account = getAccount()
  if (!account || !isAccountSyncOn()) return
  const snapshot = takeSnapshot()
  if (snapshot === (localStorage.getItem(SYNCED_KEY) ?? '{}')) return
  if (!(await push(account.userId, `{"settings":${snapshot}}`))) return
  localStorage.setItem(SYNCED_KEY, snapshot)
  dismissToast(FAILURE_ID)
}

/** A look chosen before signing up goes to an account that has none. */
const sendLook = async () => {
  const account = getAccount()
  const look = localStorage.getItem(APPEARANCE_KEY)
  if (!account || account.hasLook || !look) return
  // It also stays here, for when the visitor signs out.
  await push(account.userId, `{"appearance":${look}}`)
}

const attempt = (task: () => Promise<void>) =>
  // Blocked storage: the next change tries again.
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
