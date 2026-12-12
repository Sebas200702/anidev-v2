/**
 * TrailerDockBar — store-connected docked trailer bar.
 *
 * @module domains/player/components/TrailerDockBar/TrailerDockBar
 */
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
import {
  buildYouTubeWatchUrl,
  isTrailerConnected,
} from '@player/utils/trailer-item'
import { FALLBACK_RATES, PRIVACY_NOTE } from './constants'
import { TrailerDockBarView } from './TrailerDockBarView'

const focusQueue = () => {
  const column = document.querySelector<HTMLElement>('[data-player-queue]')
  column?.scrollIntoView({ block: 'center' })
  column?.focus({ preventScroll: true })
}

const toggleMute = () =>
  playerStore.setState((state) => ({
    prefs: { ...state.prefs, isMuted: !state.prefs.isMuted },
  }))

const getDetail = (isConnected: boolean, isPaused: boolean, next?: string) => {
  if (!isConnected) return PRIVACY_NOTE
  if (isPaused) return 'En pausa'
  return next ? `Siguiente · ${next}` : undefined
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
  if (item?.kind !== 'trailer') return null

  const isConnected = isTrailerConnected(status, position)
  return (
    <TrailerDockBarView
      title={item.title}
      subtitle={item.subtitle}
      status={status}
      position={position}
      duration={duration}
      positionLabel={formatClock(position)}
      durationLabel={formatClock(duration)}
      detail={getDetail(isConnected, status === 'paused', nextTitle)}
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
      onQueue={focusQueue}
    />
  )
}
