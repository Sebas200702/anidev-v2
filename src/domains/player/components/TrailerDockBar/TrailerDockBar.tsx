/**
 * TrailerDockBar — store-connected docked trailer bar.
 *
 * @module domains/player/components/TrailerDockBar/TrailerDockBar
 */
import { dispatch } from '@player/commands'
import { toggleFullscreen } from '@player/components/MediaShell/browser'
import { openQueue } from '@player/components/QueueDrawer/open-queue'
import { playbackControls } from '@player/services/coordinator'
import {
  selectUpcomingUids,
  useCurrentItem,
  usePlaybackDuration,
  usePlaybackPosition,
  usePlaybackStatus,
  usePlayerStore,
} from '@player/stores/use-player-store'
import { useTrailerMeta } from '@player/services/trailer-meta'
import { playerStore } from '@player/stores/use-player-store/store'
import { formatClock } from '@player/utils/format-time'
import { getPositionAt } from '@player/utils/playback-position'
import {
  buildYouTubeWatchUrl,
  isTrailerConnected,
} from '@player/utils/trailer-item'
import { FALLBACK_RATES, PRIVACY_NOTE } from './constants'
import { TrailerDockBarView } from './TrailerDockBarView'

const toggleMute = () =>
  playerStore.setState((state) => ({
    prefs: { ...state.prefs, isMuted: !state.prefs.isMuted },
  }))

const getDetail = (isPaused: boolean, next?: string) => {
  if (isPaused) return 'Paused'
  return next ? `Next · ${next}` : undefined
}

/** Docked control block of the current trailer. */
export function TrailerDockBar() {
  const item = useCurrentItem()
  const status = usePlaybackStatus()
  const position = usePlaybackPosition()
  const duration = usePlaybackDuration()
  const isMuted = usePlayerStore((state) => state.prefs.isMuted)
  const rate = usePlayerStore((state) => state.playback.rate)
  const details = usePlayerStore((state) => state.playback.details)
  const upcoming = usePlayerStore((state) => selectUpcomingUids(state).length)
  const nextTitle = usePlayerStore((state) => {
    const uid = selectUpcomingUids(state)[0]
    return uid === undefined ? undefined : state.queue.items[uid]?.title
  })
  const meta = useTrailerMeta((state) =>
    item?.kind === 'trailer' ? state.byId[item.payload.youtubeId] : undefined
  )
  if (item?.kind !== 'trailer') return null

  const isConnected = isTrailerConnected(status, position)
  if (!isConnected) {
    return (
      <p
        data-trailer-dock-bar
        className="font-label text-[11px] tracking-[0.2em] text-neutral-400 uppercase"
      >
        {PRIVACY_NOTE}
      </p>
    )
  }
  return (
    <TrailerDockBarView
      title={meta?.title ?? item.title}
      subtitle={meta?.author ?? item.subtitle}
      status={status}
      position={position}
      duration={duration}
      positionLabel={formatClock(position)}
      durationLabel={formatClock(duration)}
      detail={getDetail(status === 'paused', nextTitle)}
      queueCount={upcoming + 1}
      isMuted={isMuted}
      rate={rate}
      rates={details?.rates ?? FALLBACK_RATES}
      captions={details?.captions}
      qualityHeight={details?.qualityHeight}
      youtubeUrl={buildYouTubeWatchUrl(item.payload.youtubeId, position)}
      onToggle={playbackControls.toggle}
      onSeek={playbackControls.seek}
      onSetRate={playbackControls.setRate}
      onSetCaptions={playbackControls.setCaptions}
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
      onQueue={openQueue}
      onFullscreen={toggleFullscreen}
    />
  )
}
