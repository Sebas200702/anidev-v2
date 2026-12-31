/**
 * AudioDockBar — store-connected docked music bar.
 *
 * @module domains/player/components/AudioDockBar/AudioDockBar
 */
import { clientText } from '@shared/i18n/translate/client'
import { selectCanNext } from '@player/stores/use-player-store/selectors'
import { CastButton } from '@player/components/CastButton'
import {
  isMobileViewport,
  openKaraoke,
} from '@player/components/KaraokeSheet/open-karaoke'
import {
  setVolume,
  toggleMute,
} from '@player/components/VolumeControl/volume-actions'
import { dispatch } from '@player/commands'
import { useRoomSession } from '@player/services/room-session'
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
import { formatClock, formatDuration } from '@player/utils/format-time'
import { getPositionAt } from '@player/utils/playback-position'
import { openQueue } from '@player/components/QueueDrawer/open-queue'
import { toggleFullscreen } from '@player/components/MediaShell/browser'
import { AudioDockBarView } from './AudioDockBarView'
import { useSettingsAside } from '@player/services/settings-aside'
import {
  useIsMusicBusy,
  useMusicMode,
} from '@player/components/music-mode-toggle'
import { useMusicBar } from './use-music-bar'

/** Frame line when playback failed. */
const getDetail = (status: string) =>
  status === 'error' ? clientText("Couldn't play") : undefined

/** Docked control block of the current music item. */
export function AudioDockBar() {
  const item = useCurrentItem()
  const canNext = usePlayerStore(selectCanNext)
  const locked = useRoomSession((state) => state.locked)
  const status = usePlaybackStatus()
  const position = usePlaybackPosition()
  const duration = usePlaybackDuration()
  const isMuted = usePlayerStore((state) => state.prefs.isMuted)
  const volume = usePlayerStore((state) => state.prefs.volume)
  const upcoming = usePlayerStore((state) => selectUpcomingUids(state).length)
  const music = useMusicBar()
  const mode = useMusicMode()
  const isBusy = useIsMusicBusy()
  const isSettingsOpen = useSettingsAside((state) => state.isOpen)
  if (!item) return null

  return (
    <AudioDockBarView
      locked={locked}
      title={item.title}
      artist={item.subtitle}
      status={status}
      isBusy={isBusy}
      position={position}
      duration={duration}
      positionLabel={formatClock(position)}
      durationLabel={formatDuration(duration)}
      detail={music.notice ?? getDetail(status)}
      summary={music.summary}
      isLyricsVisible={music.isLyricsVisible}
      onToggleLyrics={music.onToggleLyrics}
      isSettingsOpen={isSettingsOpen}
      isVideo={mode.isVideo}
      hasVideo={mode.hasVideo}
      isSwitching={mode.isSwitching}
      onToggleMode={mode.onToggle}
      onModeIntent={mode.onIntent}
      onFullscreen={() =>
        isMobileViewport() && !mode.isVideo ? openKaraoke() : toggleFullscreen()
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
      onQueue={openQueue}
    />
  )
}
