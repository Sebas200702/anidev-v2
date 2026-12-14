/**
 * AudioDockBar — store-connected docked music bar.
 *
 * @module domains/player/components/AudioDockBar/AudioDockBar
 */
import { CastButton } from '@player/components/CastButton'
import {
  isMobileViewport,
  openKaraoke,
} from '@player/components/KaraokeSheet/open-karaoke'
import { MusicExtras, MusicLoopMarkers } from '@player/components/MusicExtras'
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

/** Passing notice; otherwise the meta line shows the settings summary. */
const getDetail = (status: string) =>
  status === 'error' ? "Couldn't play" : undefined

/** Docked control block of the current music item. */
export function AudioDockBar() {
  const item = useCurrentItem()
  const status = usePlaybackStatus()
  const position = usePlaybackPosition()
  const duration = usePlaybackDuration()
  const isMuted = usePlayerStore((state) => state.prefs.isMuted)
  const volume = usePlayerStore((state) => state.prefs.volume)
  const upcoming = usePlayerStore((state) => selectUpcomingUids(state).length)
  const music = useMusicBar()
  const isSettingsOpen = useSettingsAside((state) => state.isOpen)
  if (!item) return null
  // The engine's mode, not the item's: the aside changes it in place.
  const isVideo = item.kind === 'music' && music.isVideo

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
      onDetailAction={music.notice ? music.action : undefined}
      summary={music.summary}
      isLyricsVisible={music.isLyricsVisible}
      onToggleLyrics={music.onToggleLyrics}
      extra={<MusicExtras />}
      isSettingsOpen={isSettingsOpen}
      timelineOverlay={<MusicLoopMarkers />}
      onFullscreen={() =>
        isMobileViewport() ? openKaraoke() : toggleFullscreen()
      }
      queueCount={upcoming + 1}
      isMuted={isMuted}
      volume={volume}
      onVolume={setVolume}
      cast={isVideo ? <CastButton /> : undefined}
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
      onToggleMute={toggleMute}
      onQueue={focusQueue}
    />
  )
}
