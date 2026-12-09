/**
 * Client controller for every {@link ShareButton} on the page.
 *
 * @module shared/components/share-button/script
 * @remarks
 * Plain script, no framework. Reads the payload from `data-*` attributes and
 * delegates the share/copy decision to {@link shareLink}.
 */
import { SHARE_MESSAGES } from './constants'
import { shareLink } from './helpers'
import type { ShareCapabilities } from './types'

const getCapabilities = (): ShareCapabilities => ({
  share:
    typeof navigator.share === 'function'
      ? (data) => navigator.share(data)
      : undefined,
  clipboard: navigator.clipboard,
})

const bindButton = (button: HTMLButtonElement): (() => void) => {
  const status = button.parentElement?.querySelector<HTMLElement>(
    '[data-share-status]'
  )
  const { url = '', title = '', text } = button.dataset

  const onClick = async () => {
    const outcome = await shareLink({ url, title, text }, getCapabilities())
    if (!status) return
    // Clear first so repeating the same message is announced again.
    status.textContent = ''
    status.textContent = SHARE_MESSAGES[outcome]
  }

  button.addEventListener('click', onClick)
  return () => button.removeEventListener('click', onClick)
}

/**
 * Wires every share button currently in the DOM.
 *
 * @returns A disposer; call it before re-initialising on `astro:page-load`
 */
export const initShareButtons = (): (() => void) => {
  const buttons = document.querySelectorAll<HTMLButtonElement>(
    '[data-share-button]'
  )
  const disposers = Array.from(buttons, bindButton)
  return () => {
    for (const dispose of disposers) dispose()
  }
}
