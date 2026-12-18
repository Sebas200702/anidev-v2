/**
 * Re-applies the mini player rule when its preferences change.
 *
 * @module domains/player/components/MediaShell/mini-prefs-watch
 * @remarks
 * The settings page writes them while the player is on screen; without this
 * the rule would only run on the next navigation or dock event.
 */
import { playerStore } from '@player/stores/use-player-store/store'

type Store = Pick<typeof playerStore, 'subscribe'>

/**
 * Calls `apply(true)` whenever the mini player is enabled, disabled, or its
 * kinds or leave behaviour change.
 *
 * @returns A function that stops it.
 */
export const startMiniPrefsWatch = (
  apply: (isRetuned: boolean) => void,
  store: Store = playerStore
): (() => void) =>
  store.subscribe((state, previous) => {
    const { isEnabled, kinds, onLeave } = state.prefs.mini
    const before = previous.prefs.mini
    if (
      isEnabled !== before.isEnabled ||
      kinds !== before.kinds ||
      onLeave !== before.onLeave
    )
      apply(true)
  })
