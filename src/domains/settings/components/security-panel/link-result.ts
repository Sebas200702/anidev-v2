/**
 * Says why linking an account did not work, when the provider sends the
 * visitor back with `?error=`.
 *
 * @module domains/settings/components/security-panel/link-result
 */
import { clientText } from '@shared/i18n/translate/client'
import { getProviderErrorMessage } from '@auth/components/auth-form/helpers'
import { toastFailure } from '@settings/utils/change-toast'

/** Provider asked for, kept across the round trip. */
const ASKED_KEY = 'anidev:linking'
const PARAMS = ['error', 'error_description']

const takeAsked = (): string | null => {
  try {
    const name = sessionStorage.getItem(ASKED_KEY)
    sessionStorage.removeItem(ASKED_KEY)
    return name
  } catch {
    return null
  }
}

/** Reads the error once and drops it from the address. */
const report = () => {
  const code = new URLSearchParams(window.location.search).get('error')
  if (!code) return
  const url = new URL(window.location.href)
  const name = takeAsked()
  toastFailure(
    'link',
    clientText('Could not link {name}', {
      name: name ?? clientText('your account'),
    }),
    {
      detail: clientText(getProviderErrorMessage(code) ?? ''),
    }
  )
  for (const param of PARAMS) url.searchParams.delete(param)
  window.history.replaceState(
    window.history.state,
    '',
    `${url.pathname}${url.search}${url.hash}`
  )
}

export const bindLinkResult = (root: HTMLElement, signal: AbortSignal) => {
  root.addEventListener(
    'submit',
    (event) => {
      const form = (event.target as Element).closest<HTMLElement>(
        '[data-security-link]'
      )
      if (!form) return
      try {
        sessionStorage.setItem(ASKED_KEY, form.dataset.securityLink ?? '')
      } catch {
        // Blocked storage: the message just does not name the provider.
      }
    },
    { signal }
  )
  report()
}
