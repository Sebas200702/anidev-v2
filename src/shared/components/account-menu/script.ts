/**
 * Sign-out handler of `AccountMenu`.
 *
 * @module shared/components/account-menu/script
 * @remarks
 * Listens on the document, so it keeps working when a client navigation
 * replaces the header. Only emitted for signed-in users (or hydrated by
 * `client-session/runtime.ts`); anonymous visitors load zero JS for this menu.
 */
import { toast } from '@components/toaster'
import { readMessages } from '@shared/i18n/client'
import { clearCachedShell } from '@utils/client-session/storage'
import { accountMenuEnglish } from './messages.en'

const HTTP_UNAUTHORIZED = 401

const signOut = async (button: HTMLButtonElement) => {
  button.disabled = true
  try {
    const response = await fetch('/api/auth/logout', { method: 'POST' })
    // Without a session there is nothing left to close.
    if (response.ok || response.status === HTTP_UNAUTHORIZED) {
      clearCachedShell()
      window.location.reload()
      return
    }
  } catch {
    // Same message as a rejected request.
  }
  button.disabled = false
  const t = readMessages('account-menu', accountMenuEnglish)
  toast({
    id: 'sign-out',
    kind: 'error',
    title: t.signOutFailed,
    action: { label: t.retry, run: () => signOut(button) },
  })
}

const onClick = (event: MouseEvent) => {
  const target = event.target instanceof Element ? event.target : null
  const button = target?.closest<HTMLButtonElement>('[data-sign-out]')
  if (button) void signOut(button)
}

let disposeCurrent: (() => void) | undefined

/**
 * Installs the delegated sign-out click handler (idempotent).
 *
 * @returns A function that removes the listener
 */
export const initAccountMenu = (): (() => void) => {
  disposeCurrent?.()
  document.addEventListener('click', onClick)
  const dispose = () => document.removeEventListener('click', onClick)
  disposeCurrent = dispose
  return dispose
}
