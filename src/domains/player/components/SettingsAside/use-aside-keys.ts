/**
 * Keyboard and pointer of the open settings aside: Esc closes, ⌫ goes back
 * a level, a press outside closes it (the scrim over the video resumes). A press on the player itself (video,
 * bar) closes without resuming, since that press acts on playback.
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
      // The scrim covers the picture: dismissing it resumes what was playing.
      if (target.closest('[data-settings-scrim]')) return closeSettings()
      closeSettings({ resume: !target.closest('[data-player-region]') })
    }
    document.addEventListener('keydown', onKey)
    document.addEventListener('pointerdown', onPointer)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.removeEventListener('pointerdown', onPointer)
    }
  }, [isOpen])
}
