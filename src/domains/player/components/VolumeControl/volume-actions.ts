/**
 * Store actions shared by every volume control.
 *
 * @module domains/player/components/VolumeControl/volume-actions
 */
import { playerStore } from '@player/stores/use-player-store/store'

/** Sets the volume (0-1) and unmutes, like dragging a slider does. */
export const setVolume = (volume: number): void =>
  playerStore.setState((state) => ({
    prefs: { ...state.prefs, volume, isMuted: false },
  }))

/** Flips the mute preference. */
export const toggleMute = (): void =>
  playerStore.setState((state) => ({
    prefs: { ...state.prefs, isMuted: !state.prefs.isMuted },
  }))
