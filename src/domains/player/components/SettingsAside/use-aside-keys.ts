/**
 * Keyboard and pointer of the open settings aside: Esc closes, ⌫ goes back
 * a level, and a press anywhere outside it (the scrim, the bar, the page)
 * closes it.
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
    const onPointer = (event: PointerEvent) => {
      const target = event.target
      if (!(target instanceof Element)) return
      if (target.closest('[data-settings-aside], [data-settings-trigger]'))
        return
      closeSettings()
    }
    document.addEventListener('keydown', onKey)
    document.addEventListener('pointerdown', onPointer)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.removeEventListener('pointerdown', onPointer)
    }
  }, [isOpen])
}
