/**
 * Keyboard of the open settings aside: Esc closes, ⌫ goes back a level.
 *
 * @module domains/player/components/SettingsAside/use-aside-keys
 */
import {
  closeSettings,
  popSettingsView,
  settingsAsideStore,
} from '@player/services/settings-aside'
import { useEffect } from 'react'

const isTyping = (target: EventTarget | null) =>
  target instanceof HTMLElement &&
  (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName))

export const useAsideKeys = (isOpen: boolean): void => {
  useEffect(() => {
    if (!isOpen) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        closeSettings()
      } else if (
        event.key === 'Backspace' &&
        !isTyping(event.target) &&
        settingsAsideStore.getState().stack.length > 0
      ) {
        event.preventDefault()
        popSettingsView()
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [isOpen])
}
