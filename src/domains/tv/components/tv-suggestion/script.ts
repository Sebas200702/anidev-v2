/**
 * Offers TV mode on a television, until it is closed.
 *
 * @module domains/tv/components/tv-suggestion/script
 * @remarks
 * Runs in the browser because the HTML is cached for everybody. It never
 * redirects: some people do prefer the site on their TV.
 */
import { toTvHref } from '@tv/utils/tv-href'
import { isTvBrowser } from './is-tv'

const DISMISSED_KEY = 'anidev:tv:suggestion-closed'

const isDismissed = (): boolean => {
  try {
    return localStorage.getItem(DISMISSED_KEY) !== null
  } catch {
    return false
  }
}

const dismiss = (): void => {
  try {
    localStorage.setItem(DISMISSED_KEY, '1')
  } catch {
    // Storage off: it comes back on the next page.
  }
}

/** Shows the offer of this page when it applies. */
export const bindTvSuggestion = (
  userAgent: string = navigator.userAgent
): void => {
  const offer = document.querySelector<HTMLElement>('[data-tv-suggestion]')
  if (
    !offer ||
    !isTvBrowser(userAgent, navigator.maxTouchPoints) ||
    isDismissed()
  )
    return
  const href = toTvHref(location.pathname)
  if (href) offer.querySelector('a')?.setAttribute('href', href)
  offer.querySelector('button')?.addEventListener('click', () => {
    dismiss()
    offer.hidden = true
  })
  offer.hidden = false
}
