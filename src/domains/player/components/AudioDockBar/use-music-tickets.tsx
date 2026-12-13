/**
 * Connects the music tickets to the session, the preferences and the engine.
 *
 * @module domains/player/components/AudioDockBar/use-music-tickets
 */
import { MusicExtras } from '@player/components/MusicExtras'
import { MusicTickets } from '@player/components/MusicTickets'
import { musicControls, useMusicSession } from '@player/engines/audio/session'
import { lyricsPrefsStore, useLyricsPrefs } from '@player/services/lyrics'
import { usePlayerStore } from '@player/stores/use-player-store'
import { playerStore } from '@player/stores/use-player-store/store'

const setCrossfade = (seconds: number) =>
  playerStore.setState((state) => ({
    prefs: { ...state.prefs, crossfadeSeconds: seconds },
  }))

/** Notice the surface shows when a change could not be applied. */
export const getMusicNotice = (notice?: string): string | undefined => {
  if (notice === 'no-video') return 'No video for this song'
  if (notice === 'video-failed') return 'Could not load video'
  return notice ? "Couldn't switch" : undefined
}

/** Tickets row and the notice of the music session. */
export const useMusicTickets = (queue: {
  count: number
  onQueue: () => void
}) => {
  const session = useMusicSession((state) => state)
  const crossfadeSeconds = usePlayerStore(
    (state) => state.prefs.crossfadeSeconds
  )
  const isLyricsVisible = useLyricsPrefs((state) => state.isVisible)
  const tickets = (
    <>
      <MusicTickets
        mode={session.mode}
        isSwitching={session.isSwitching}
        pendingMode={session.pendingMode}
        hasVideo={session.hasVideo}
        versions={session.versions}
        version={session.version}
        resolutions={session.resolutions}
        resolution={session.resolution}
        crossfadeSeconds={crossfadeSeconds}
        isLyricsVisible={isLyricsVisible}
        isNormalized={session.normalize}
        queueCount={queue.count}
        onQueue={queue.onQueue}
        onMode={(mode) => void musicControls.setMode(mode)}
        onVersion={(version) => void musicControls.setVersion(version)}
        onResolution={(value) => void musicControls.setResolution(value)}
        onCrossfade={setCrossfade}
        onToggleLyrics={() => lyricsPrefsStore.getState().toggleVisible()}
        onToggleNormalize={() => musicControls.setNormalize(!session.normalize)}
      />
      <MusicExtras />
    </>
  )
  const action =
    session.notice === 'video-failed'
      ? { label: 'Retry', run: () => void musicControls.setMode('video') }
      : undefined
  return { tickets, notice: getMusicNotice(session.notice), action }
}
