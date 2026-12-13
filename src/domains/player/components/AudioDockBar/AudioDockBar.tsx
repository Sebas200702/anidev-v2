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
import { MusicLoopMarkers } from '@player/components/MusicExtras'
import { setVolume } from '@player/components/VolumeControl/volume-actions'
import { dispatch } from '@player/commands'
import { useMusicSession } from '@player/engines/audio/session'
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
import { useMusicTickets } from './use-music-tickets'

const focusQueue = () => {
  const column = document.querySelector<HTMLElement>('[data-player-queue]')
  column?.scrollIntoView({ block: 'center' })
  column?.focus({ preventScroll: true })
}

const toggleMute = () =>
  playerStore.setState((state) => ({
    prefs: { ...state.prefs, isMuted: !state.prefs.isMuted },
  }))

const getDetail = (status: string, nextTitle?: string) => {
  if (status === 'paused') return 'Paused'
  if (status === 'error') return "Couldn't play"
  return nextTitle ? `Next · ${nextTitle}` : undefined
}

/** Docked control block of the current music item. */
export function AudioDockBar() {
  const item = useCurrentItem()
  const status = usePlaybackStatus()
  const position = usePlaybackPosition()
  const duration = usePlaybackDuration()
  const isMuted = usePlayerStore((state) => state.prefs.isMuted)
  const volume = usePlayerStore((state) => state.prefs.volume)
  const upcoming = usePlayerStore((state) => selectUpcomingUids(state).length)
  const nextTitle = usePlayerStore((state) => {
    const uid = selectUpcomingUids(state)[0]
    return uid === undefined ? undefined : state.queue.items[uid]?.title
  })
  const { tickets, notice, action } = useMusicTickets({
    count: upcoming + 1,
    onQueue: focusQueue,
  })
  const sessionMode = useMusicSession((state) => state.mode)
  if (!item) return null
  // The engine's mode, not the item's: the tickets change it in place.
  const isVideo = item.kind === 'music' && sessionMode === 'video'

  return (
    <AudioDockBarView
      title={item.title}
      artist={item.subtitle}
      status={status}
      position={position}
      duration={duration}
      positionLabel={formatClock(position)}
      durationLabel={formatClock(duration)}
      detail={notice ?? getDetail(status, nextTitle)}
      onDetailAction={notice ? action : undefined}
      tickets={tickets}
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
