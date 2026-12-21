/**
 * Idle detection of the fullscreen bars.
 *
 * @module domains/player/components/MusicFullscreenBar/use-idle
 */
import { useIdleTimer } from '@hooks/use-idle-timer'
import { usePlayerStore } from '@player/stores/use-player-store'

const WAKE_EVENTS = ['pointermove', 'pointerdown', 'keydown'] as const

/** `true` after `delayMs` without pointer movement, presses or keys. */
export const useIdle = (delayMs: number): boolean =>
  useIdleTimer(delayMs, { events: WAKE_EVENTS }).isIdle

/** Longest delay a timer takes: the controls never hide. */
const NEVER_MS = 2 ** 31 - 1

/** Whether the fullscreen controls should hide, after the chosen time. */
export const useControlsIdle = (): boolean => {
  const seconds = usePlayerStore(
    (state) => state.prefs.controls.hideAfterSeconds
  )
  return useIdle(seconds > 0 ? seconds * 1000 : NEVER_MS)
}
