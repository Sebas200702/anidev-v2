/**
 * Brings the settings of a signed-in account to an edge-cached page.
 *
 * @module domains/settings/utils/account-hydrate/util
 * @remarks
 * Cached HTML is the same for everybody, so it has no `#account-settings`
 * element. The client shell fires `ACCOUNT_LOADED_EVENT` when `/api/user/me`
 * answers; this adds the element, takes the account's settings the way the
 * boot script does on any other page and starts sending changes back.
 */
import { ACCOUNT_ELEMENT_ID } from '@settings/constants'
import { syncAccountNow } from '@settings/utils/account-sync'
import { ACCOUNT_LOADED_EVENT } from '@utils/client-session'

let current: unknown

const addElement = (account: unknown) => {
  if (document.getElementById(ACCOUNT_ELEMENT_ID)) return false
  const element = document.createElement('script')
  element.type = 'application/json'
  element.id = ACCOUNT_ELEMENT_ID
  element.textContent = JSON.stringify(account).replaceAll(
    '<',
    String.raw`\u003c`
  )
  document.head.append(element)
  return true
}

const onAccount = (event: Event) => {
  const { detail } = event as CustomEvent<unknown>
  if (!detail) {
    // Signed out: a later sign-in by client navigation must adopt its own.
    current = undefined
    document.getElementById(ACCOUNT_ELEMENT_ID)?.remove()
    return
  }
  current = detail
  // A page that came with its account (not cached) already took it.
  if (!addElement(detail)) return
  window.adoptAccountSettings?.(detail)
  window.applySettings?.()
  syncAccountNow()
}

/** Listens for the account of the viewer; call it once, before the shell. */
export const bindAccountHydration = (): void => {
  document.addEventListener(ACCOUNT_LOADED_EVENT, onAccount)
  // A client navigation brings a new `<head>` without the element.
  document.addEventListener('astro:page-load', () => {
    if (current) addElement(current)
  })
}
