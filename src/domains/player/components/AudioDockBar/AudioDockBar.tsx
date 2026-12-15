/**
 * AudioDockBar — store-connected docked music bar.
 *
 * @module domains/player/components/AudioDockBar/AudioDockBar
 */
import { selectCanNext } from '@player/stores/use-player-store/selectors'
import { CastButton } from '@player/components/CastButton'
import {
  isMobileViewport,
  openKaraoke,
} from '@player/components/KaraokeSheet/open-karaoke'
import { MusicLoopMarkers } from '@player/components/MusicExtras'
import {
  setVolume,
  toggleMute,
} from '@player/components/VolumeControl/volume-actions'
import { dispatch } from '@player/commands'
import { playbackControls } from '@player/services/coordinator'
import {
  selectUpcomingUids,
  useCurrentItem,
  usePlaybackDuration,
  usePlaybackPosition,
  usePlaybackStatus,
  usePlayerStore,
} from '@player/stores/use-player-store'
import { playerStore } from '@player/stores/use-player-store/store'
import { formatClock } from '@player/utils/format-time'
import { getPositionAt } from '@player/utils/playback-position'
import { toggleFullscreen } from '@player/components/MediaShell/browser'
import { AudioDockBarView } from './AudioDockBarView'
import { useSettingsAside } from '@player/services/settings-aside'
import { useMusicBar } from './use-music-bar'

const focusQueue = () => {
  const column = document.querySelector<HTMLElement>('[data-player-queue]')
  column?.scrollIntoView({ block: 'center' })
  column?.focus({ preventScroll: true })
}

/** Frame notice when playback failed. */
const getDetail = (status: string) =>
  status === 'error' ? "Couldn't play" : undefined

/** Docked control block of the current music item. */
export function AudioDockBar() {
  const item = useCurrentItem()
  const canNext = usePlayerStore(selectCanNext)
  const status = usePlaybackStatus()
  const position = usePlaybackPosition()
  const duration = usePlaybackDuration()
  const isMuted = usePlayerStore((state) => state.prefs.isMuted)
  const volume = usePlayerStore((state) => state.prefs.volume)
  const upcoming = usePlayerStore((state) => selectUpcomingUids(state).length)
  const music = useMusicBar()
  const isSettingsOpen = useSettingsAside((state) => state.isOpen)
  if (!item) return null

  return (
    <AudioDockBarView
      title={item.title}
      artist={item.subtitle}
      status={status}
      position={position}
      duration={duration}
      positionLabel={formatClock(position)}
      durationLabel={formatClock(duration)}
      detail={music.notice ?? getDetail(status)}
      summary={music.summary}
      isLyricsVisible={music.isLyricsVisible}
      onToggleLyrics={music.onToggleLyrics}
      isSettingsOpen={isSettingsOpen}
      timelineOverlay={<MusicLoopMarkers />}
      onFullscreen={() =>
        isMobileViewport() ? openKaraoke() : toggleFullscreen()
      }
      queueCount={upcoming + 1}
      isMuted={isMuted}
      volume={volume}
      onVolume={setVolume}
      cast={<CastButton />}
      onToggle={playbackControls.toggle}
      onSeek={playbackControls.seek}
      onPrevious={() =>
        dispatch({
          type: 'previous',
          positionSeconds: getPositionAt(
            playerStore.getState().playback,
            Date.now()
          ),
        })
      }
      onNext={() => dispatch({ type: 'next', reason: 'user' })}
      canNext={canNext}
      onToggleMute={toggleMute}
      onQueue={focusQueue}
    />
  )
}
