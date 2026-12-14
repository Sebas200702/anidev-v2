/**
 * The music settings inputs, from the music session, the listening
 * preferences and the extras (sleep timer, loop A–B).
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
import { isLoopActive } from '@player/utils/ab-loop'
import { formatSleepRemaining, getSleepLabel } from '@player/utils/sleep-timer'
import type { MusicSettingsInput } from './trees/music-types'
import { useLyricsSettings } from './use-lyrics-settings'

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
  const loop = useMusicExtras((state) => state.loop)
  const lyrics = useLyricsSettings(session.mode === 'audio')
  let loopStep: MusicSettingsInput['loopStep'] = 'off'
  if (isLoopActive(loop)) loopStep = 'on'
  else if (loop.a !== undefined) loopStep = 'a'
  return {
    mode: session.mode,
    pendingMode: session.pendingMode,
    hasVideo: session.hasVideo,
    versions: session.versions,
    version: session.version,
    resolutions: session.resolutions,
    resolution: session.resolution,
    crossfadeSeconds,
    isNormalized: session.normalize,
    sleep,
    sleepLabel:
      sleep?.kind === 'time' && remainingMs !== undefined
        ? formatSleepRemaining(remainingMs)
        : getSleepLabel(sleep, 0),
    loopStep,
    lyrics,
    onMode: (mode) => void musicControls.setMode(mode),
    onVersion: (version) => void musicControls.setVersion(version),
    onResolution: (value) => void musicControls.setResolution(value),
    onCrossfade: setCrossfade,
    onToggleNormalize: () => musicControls.setNormalize(!session.normalize),
    onSleep: musicExtrasControls.setSleep,
    onCancelSleep: musicExtrasControls.cancelSleep,
    onMarkLoop: musicExtrasControls.markLoop,
    onClearLoop: musicExtrasControls.clearLoop,
  }
}
