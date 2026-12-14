/**
 * Music state the bar shows: the passing notice (with Retry), the settings
 * summary and the lyrics toggle.
 *
 * @module domains/player/components/AudioDockBar/use-music-bar
 */
import { musicControls, useMusicSession } from '@player/engines/audio/session'
import { lyricsPrefsStore, useLyricsPrefs } from '@player/services/lyrics'
import { usePlayerStore } from '@player/stores/use-player-store'
import { buildMusicSummary } from '@player/utils/music-summary'

/** Notice of the meta line for a music session notice code. */
export const getMusicNotice = (notice?: string): string | undefined => {
  if (notice === 'no-video') return 'No video for this song'
  if (notice === 'video-failed') return 'Could not load video'
  return notice ? "Couldn't switch" : undefined
}

const toggleLyrics = () => lyricsPrefsStore.getState().toggleVisible()

export const useMusicBar = () => {
  const session = useMusicSession((state) => state)
  const crossfadeSeconds = usePlayerStore(
    (state) => state.prefs.crossfadeSeconds
  )
  const isLyricsVisible = useLyricsPrefs((state) => state.isVisible)
  const isVideo = session.mode === 'video'
  return {
    isVideo,
    notice: getMusicNotice(session.notice),
    action:
      session.notice === 'video-failed'
        ? { label: 'Retry', run: () => void musicControls.setMode('video') }
        : undefined,
    summary: buildMusicSummary({
      mode: session.mode,
      resolution: session.resolution ?? session.resolutions[0],
      versions: session.versions,
      version: session.version,
      crossfadeSeconds,
    }),
    isLyricsVisible,
    onToggleLyrics: isVideo ? undefined : toggleLyrics,
  }
}
