/**
 * Saves the "Remember my choice" quality rule of the quality menu.
 *
 * @module domains/player/components/EpisodeDockBar/remember-quality
 */
import { playerStore } from '@player/stores/use-player-store/store'
import type { QualityPref } from '@player/types'

/** Saves the quality rule; a fixed rule keeps the height on screen. */
export const rememberQuality = (
  mode: QualityPref['mode'],
  activeHeight?: number
) =>
  playerStore.setState((state) => {
    const { quality } = state.prefs.video
    const height =
      mode === 'fixed' ? (activeHeight ?? quality.height) : quality.height
    return {
      prefs: {
        ...state.prefs,
        video: { ...state.prefs.video, quality: { mode, height } },
      },
    }
  })
