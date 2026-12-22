/**
 * TrailerDockBar — store-connected docked trailer bar.
 *
 * @module domains/player/components/TrailerDockBar/TrailerDockBar
 */
import { toggleFullscreen } from '@player/components/MediaShell/browser'
import { useTrailerSettings } from '@player/components/SettingsAside/use-trailer-settings'
import {
  setVolume,
  toggleMute,
} from '@player/components/VolumeControl/volume-actions'
import { dispatch } from '@player/commands'
import { useRoomSession } from '@player/services/room-session'
import { playbackControls } from '@player/services/coordinator'
import { useSettingsAside } from '@player/services/settings-aside'
import {
  useCurrentItem,
  usePlaybackDuration,
  usePlaybackPosition,
  usePlaybackStatus,
  usePlayerStore,
} from '@player/stores/use-player-store'
import { useTrailerMeta } from '@player/services/trailer-meta'
import { selectCanNext } from '@player/stores/use-player-store/selectors'
import { formatClock, formatDuration } from '@player/utils/format-time'
import {
  buildYouTubeWatchUrl,
  isTrailerConnected,
} from '@player/utils/trailer-item'
import { buildTrailerSummary } from './helpers'
import { TrailerDockBarView } from './TrailerDockBarView'

const goPrevious = () => dispatch({ type: 'previous', positionSeconds: 0 })
const goNext = () => dispatch({ type: 'next', reason: 'user' })

/** Docked control block of the current trailer. */
export function TrailerDockBar() {
  const item = useCurrentItem()
  const status = usePlaybackStatus()
  const position = usePlaybackPosition()
  const duration = usePlaybackDuration()
  const isMuted = usePlayerStore((state) => state.prefs.isMuted)
  const volume = usePlayerStore((state) => state.prefs.volume)
  const settings = useTrailerSettings()
  const locked = useRoomSession((state) => state.locked)
  const isRoom = useRoomSession((state) => state.room !== null)
  const canNext = usePlayerStore((state) => isRoom && selectCanNext(state))
  const isSettingsOpen = useSettingsAside((state) => state.isOpen)
  const meta = useTrailerMeta((state) =>
    item?.kind === 'trailer' ? state.byId[item.payload.youtubeId] : undefined
  )
  if (item?.kind !== 'trailer') return null

  const isConnected = isTrailerConnected(status, position)
  // Before the first play the frame carries the privacy caption itself.
  if (!isConnected) return null
  return (
    <TrailerDockBarView
      locked={locked}
      skip={
        isRoom ? { onPrevious: goPrevious, onNext: goNext, canNext } : undefined
      }
      title={meta?.title ?? item.title}
      subtitle={meta?.author ?? item.subtitle}
      status={status}
      position={position}
      duration={duration}
      positionLabel={formatClock(position)}
      durationLabel={formatDuration(duration)}
      summary={buildTrailerSummary(settings)}
      youtubeUrl={buildYouTubeWatchUrl(item.payload.youtubeId, position)}
      isMuted={isMuted}
      volume={volume}
      onVolume={setVolume}
      onToggle={playbackControls.toggle}
      onSeek={playbackControls.seek}
      onToggleMute={toggleMute}
      isSettingsOpen={isSettingsOpen}
      onFullscreen={toggleFullscreen}
    />
  )
}
