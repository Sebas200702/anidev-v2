/**
 * Client "copy link" button for a playground state.
 *
 * @module shared/components/showcase/copy-link
 * @remarks
 * The URL already is the state, so the button only writes `location.href` to
 * the clipboard. It ships `hidden` and is revealed when the Clipboard API
 * exists.
 */
import { clientText } from '@shared/i18n/translate/client'

interface CopyLinkHandle {
  destroy: () => void
}

/**
 * Wires every `[data-copy-link]` button in the DOM.
 *
 * @returns A disposer, or `undefined` when there is none or no clipboard
 */
export const initCopyLink = (): CopyLinkHandle | undefined => {
  const buttons = [
    ...document.querySelectorAll<HTMLButtonElement>('[data-copy-link]'),
  ]
  if (buttons.length === 0 || !navigator.clipboard) return

  const timers = new Map<HTMLButtonElement, ReturnType<typeof setTimeout>>()
  const onClick = (event: Event) => {
    const button = event.currentTarget as HTMLButtonElement
    const label = button.querySelector('[data-copy-label]')
    void navigator.clipboard.writeText(location.href).then(() => {
      if (!label) return
      label.textContent = clientText('Link copied')
      clearTimeout(timers.get(button))
      timers.set(
        button,
        setTimeout(() => {
          label.textContent = clientText('Copy link')
        }, 1800)
      )
    })
  }

  for (const button of buttons) {
    button.hidden = false
    button.addEventListener('click', onClick)
  }

  return {
    destroy: () => {
      for (const button of buttons) button.removeEventListener('click', onClick)
      for (const timer of timers.values()) clearTimeout(timer)
    },
  }
}
