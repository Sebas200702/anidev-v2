/**
 * Closing rules and sign-out of `AccountMenu`.
 *
 * @module shared/components/account-menu/script
 * @remarks
 * Listens on the document, so it keeps working when a client navigation
 * replaces the header.
 */
import { clearCachedShell } from '@utils/client-session'

const OPEN_MENU = 'details[data-account-menu][open]'
const FAILED = 'Could not sign out. Try again'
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
  const label = button.querySelector('[data-sign-out-label]')
  if (label) label.textContent = FAILED
}

const onClick = (event: MouseEvent) => {
  const target = event.target instanceof Element ? event.target : null
  const button = target?.closest<HTMLButtonElement>('[data-sign-out]')
  if (button) void signOut(button)
  const menu = document.querySelector<HTMLDetailsElement>(OPEN_MENU)
  if (menu && !menu.contains(target)) menu.open = false
}

const onKeyDown = (event: KeyboardEvent) => {
  if (event.key !== 'Escape') return
  const menu = document.querySelector<HTMLDetailsElement>(OPEN_MENU)
  if (!menu) return
  menu.open = false
  menu.querySelector('summary')?.focus()
}

/**
 * Starts the menu.
 *
 * @returns A function that stops it
 */
export const initAccountMenu = (): (() => void) => {
  document.addEventListener('click', onClick)
  document.addEventListener('keydown', onKeyDown)
  return () => {
    document.removeEventListener('click', onClick)
    document.removeEventListener('keydown', onKeyDown)
  }
}
