/**
 * Closes a modal on Escape wherever the focus is.
 *
 * @module domains/player/components/PrefsPanel/use-escape-close
 * @remarks
 * A key handler on the dialog only fires with focus inside it; after a click
 * on a non-focusable area the focus falls back to `body` and Escape did
 * nothing. A document listener keeps the key working, and defers to controls
 * that already handled it (an open menu closes first).
 */
import { useEffect } from 'react'

/** Calls `onClose` on Escape while `isOpen`. */
export const useEscapeClose = (isOpen: boolean, onClose: () => void): void => {
  useEffect(() => {
    if (!isOpen) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented) return
      onClose()
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [isOpen, onClose])
}
