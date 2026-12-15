/**
 * MusicFullscreenBar — store-connected control bar for fullscreen music.
 *
 * @module domains/player/components/MusicFullscreenBar/MusicFullscreenBar
 * @remarks
 * Portaled into the media layer's overlay slot, so it is inside the
 * fullscreen element, over the video or the lyric view. It hides after 3 s
 * without pointer movement while playing and stays visible when paused.
 */
import { selectCanNext } from '@player/stores/use-player-store/selectors'
import { CastButton } from '@player/components/CastButton'
import { FullscreenQueuePanel } from '@player/components/EpisodeFullscreenBar/FullscreenQueuePanel'
import { QueueColumn } from '@player/components/QueueColumn'
import { toggleFullscreen } from '@player/components/MediaShell/browser'
import { MusicLoopMarkers } from '@player/components/MusicExtras'
import { dispatch } from '@player/commands'
import { playbackControls } from '@player/services/coordinator'
import { useSettingsAside } from '@player/services/settings-aside'
import {
  selectUpcomingUids,
  useCurrentItem,
  usePlaybackDuration,
  usePlaybackPosition,
  usePlaybackStatus,
  usePlayerStore,
} from '@player/stores/use-player-store'
import { playerStore } from '@player/stores/use-player-store/store'
import { lyricsPrefsStore, useLyricsPrefs } from '@player/services/lyrics'
import { formatClock } from '@player/utils/format-time'
import { getPositionAt } from '@player/utils/playback-position'
import { useState } from 'react'
import { createPortal } from 'react-dom'
import { MusicFullscreenBarView } from './MusicFullscreenBarView'
import { useIdle } from './use-idle'

const IDLE_MS = 3000

/** Props of {@link MusicFullscreenBar}. */
export interface MusicFullscreenBarProps {
  target: HTMLElement
}

const setVolume = (volume: number) =>
  playerStore.setState((state) => ({
    prefs: { ...state.prefs, volume, isMuted: false },
  }))

const toggleMute = () =>
  playerStore.setState((state) => ({
    prefs: { ...state.prefs, isMuted: !state.prefs.isMuted },
  }))

/** Compact bar over the fullscreen music picture. */
export function MusicFullscreenBar({ target }: MusicFullscreenBarProps) {
  const item = useCurrentItem()
  const canNext = usePlayerStore(selectCanNext)
  const status = usePlaybackStatus()
  const position = usePlaybackPosition()
  const duration = usePlaybackDuration()
  const isMuted = usePlayerStore((state) => state.prefs.isMuted)
  const volume = usePlayerStore((state) => state.prefs.volume)
  const isLyricsVisible = useLyricsPrefs((state) => state.isVisible)
  const upcoming = usePlayerStore((state) => selectUpcomingUids(state).length)
  const [isQueueOpen, setIsQueueOpen] = useState(false)
  const isIdle = useIdle(IDLE_MS)
  const isSettingsOpen = useSettingsAside((state) => state.isOpen)
  if (item?.kind !== 'music') return null
  return createPortal(
    <MusicFullscreenBarView
      status={status}
      position={position}
      duration={duration}
      positionLabel={formatClock(position)}
      durationLabel={formatClock(duration)}
      isMuted={isMuted}
      volume={volume}
      isLyricsVisible={isLyricsVisible}
      isHidden={
        isIdle && status === 'playing' && !isQueueOpen && !isSettingsOpen
      }
      queueCount={upcoming + 1}
      isQueueOpen={isQueueOpen}
      onQueue={() => setIsQueueOpen((isOpen) => !isOpen)}
      queuePanel={
        isQueueOpen ? (
          <FullscreenQueuePanel onClose={() => setIsQueueOpen(false)}>
            <QueueColumn />
          </FullscreenQueuePanel>
        ) : null
      }
      timelineOverlay={<MusicLoopMarkers />}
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
      onVolume={setVolume}
      onToggleLyrics={() => lyricsPrefsStore.getState().toggleVisible()}
      onExit={toggleFullscreen}
    />,
    target
  )
}
