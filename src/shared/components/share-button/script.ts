/**
 * Client controller for every {@link ShareButton} on the page.
 *
 * @module shared/components/share-button/script
 * @remarks
 * Plain script, no framework. Reads the payload from `data-*` attributes and
 * delegates the share/copy decision to {@link shareLink}.
 */
import { clientText } from '@shared/i18n/translate/client'
import { toast } from '@components/toaster'
import { SHARE_TOASTS } from './constants'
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
  const { url = '', title = '', text } = button.dataset

  const onClick = async () => {
    const outcome = await shareLink({ url, title, text }, getCapabilities())
    const message = SHARE_TOASTS[outcome]
    if (message)
      toast({ id: 'share', ...message, title: clientText(message.title) })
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
