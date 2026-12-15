/**
 * The trailer settings inputs: YouTube's speeds, subtitles and quality from
 * the playback details, with the engine actions.
 *
 * @module domains/player/components/SettingsAside/use-trailer-settings
 */
import { FALLBACK_RATES } from '@player/components/TrailerDockBar/constants'
import { playbackControls } from '@player/services/coordinator'
import { usePlayerStore } from '@player/stores/use-player-store'
import type { TrailerSettingsInput } from './trees/trailer'

export const useTrailerSettings = (): TrailerSettingsInput => {
  const rate = usePlayerStore((state) => state.playback.rate)
  const details = usePlayerStore((state) => state.playback.details)
  return {
    rate,
    rates: details?.rates ?? FALLBACK_RATES,
    captions: details?.captions,
    qualityHeight: details?.qualityHeight,
    onSetRate: playbackControls.setRate,
    onSetCaptions: playbackControls.setCaptions,
  }
}
