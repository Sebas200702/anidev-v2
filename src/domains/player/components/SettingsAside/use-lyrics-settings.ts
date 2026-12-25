/**
 * The lyrics level inputs: the current track's languages and the viewer's
 * lyrics preferences (layers, word sync, offset).
 *
 * @module domains/player/components/SettingsAside/use-lyrics-settings
 */
import { useCurrentLyrics } from '@player/components/LyricsStage/use-current-lyrics'
import {
  lyricsPrefsStore,
  resetLyricsStyle,
  useLyricsPrefs,
} from '@player/services/lyrics'
import { getLayerOptions } from '@player/utils/lyric-timing'
import type { LyricsSettingsInput } from './trees/music-types'

/** `undefined` outside audio mode, where the lyrics do not show. */
export const useLyricsSettings = (
  isAudio: boolean
): LyricsSettingsInput | undefined => {
  const lyrics = useCurrentLyrics(isAudio)
  const { layers, sync, offsetMs, style } = useLyricsPrefs((state) => state)
  if (!isAudio) return undefined
  const prefs = lyricsPrefsStore.getState()
  return {
    options: getLayerOptions(lyrics.data?.lines ?? [], {
      romajiStatus: lyrics.data?.romajiStatus,
      languages: lyrics.data?.languages,
    }),
    layers,
    sync,
    offsetMs,
    isSynced: lyrics.data?.isSynced ?? false,
    onToggleLayer: prefs.toggleLayer,
    onSync: prefs.setSync,
    onOffset: (target) => prefs.nudgeOffset(target - offsetMs),
    style,
    onStyle: prefs.setStyle,
    onStyleReset: resetLyricsStyle,
  }
}
