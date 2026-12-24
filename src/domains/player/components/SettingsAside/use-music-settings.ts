/**
 * The music settings inputs, from the music session, the listening
 * preferences and the sleep timer.
 *
 * @module domains/player/components/SettingsAside/use-music-settings
 */
import { musicControls, useMusicSession } from '@player/engines/audio/session'
import {
  musicExtrasControls,
  useMusicExtras,
} from '@player/services/music-extras'
import { usePlayerStore } from '@player/stores/use-player-store'
import { playerStore } from '@player/stores/use-player-store/store'
import { formatSleepRemaining, getSleepLabel } from '@player/utils/sleep-timer'
import type { MusicSettingsInput } from './trees/music-types'
import { useLyricsSettings } from './use-lyrics-settings'

const setNormalize = (isEnabled: boolean) =>
  playerStore.setState((state) => ({
    prefs: {
      ...state.prefs,
      audio: { ...state.prefs.audio, normalize: isEnabled },
    },
  }))

const setCrossfade = (seconds: number) =>
  playerStore.setState((state) => ({
    prefs: { ...state.prefs, crossfadeSeconds: seconds },
  }))

export const useMusicSettings = (): MusicSettingsInput => {
  const session = useMusicSession((state) => state)
  const crossfadeSeconds = usePlayerStore(
    (state) => state.prefs.crossfadeSeconds
  )
  const sleep = useMusicExtras((state) => state.sleep)
  const remainingMs = useMusicExtras((state) => state.sleepStatus?.remainingMs)
  const lyrics = useLyricsSettings(session.mode === 'audio')
  return {
    mode: session.mode,
    pendingMode: session.pendingMode,
    hasVideo: session.hasVideo,
    versions: session.versions,
    version: session.version ?? session.defaultVersion,
    resolutions: session.resolutions,
    resolution: session.resolution ?? session.defaultResolution,
    crossfadeSeconds,
    isNormalized: session.normalize,
    sleep,
    sleepLabel:
      sleep?.kind === 'time' && remainingMs !== undefined
        ? formatSleepRemaining(remainingMs)
        : getSleepLabel(sleep, 0),
    lyrics,
    onMode: (mode) => void musicControls.setMode(mode),
    onVersion: (version) => void musicControls.setVersion(version),
    onResolution: (value) => void musicControls.setResolution(value),
    onCrossfade: setCrossfade,
    onToggleNormalize: () => setNormalize(!session.normalize),
    onSleep: musicExtrasControls.setSleep,
    onCancelSleep: musicExtrasControls.cancelSleep,
  }
}
