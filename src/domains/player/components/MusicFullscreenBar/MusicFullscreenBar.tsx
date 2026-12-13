/**
 * MusicFullscreenBar — store-connected control bar for fullscreen music.
 *
 * @module domains/player/components/MusicFullscreenBar/MusicFullscreenBar
 * @remarks
 * Portaled into the media layer's overlay slot, so it is inside the
 * fullscreen element, over the video or the lyric view. It hides after 3 s
 * without pointer movement while playing and stays visible when paused.
 */
import { CastButton } from '@player/components/CastButton'
import { FullscreenQueuePanel } from '@player/components/EpisodeFullscreenBar/FullscreenQueuePanel'
import { QueueColumn } from '@player/components/QueueColumn'
import { toggleFullscreen } from '@player/components/MediaShell/browser'
import { MusicLoopMarkers } from '@player/components/MusicExtras'
import { dispatch } from '@player/commands'
import { musicControls, useMusicSession } from '@player/engines/audio/session'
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
  const status = usePlaybackStatus()
  const position = usePlaybackPosition()
  const duration = usePlaybackDuration()
  const session = useMusicSession((state) => state)
  const isMuted = usePlayerStore((state) => state.prefs.isMuted)
  const volume = usePlayerStore((state) => state.prefs.volume)
  const isLyricsVisible = useLyricsPrefs((state) => state.isVisible)
  const upcoming = usePlayerStore((state) => selectUpcomingUids(state).length)
  const [isQueueOpen, setIsQueueOpen] = useState(false)
  const isIdle = useIdle(IDLE_MS)
  if (item?.kind !== 'music') return null
  return createPortal(
    <MusicFullscreenBarView
      status={status}
      position={position}
      duration={duration}
      positionLabel={formatClock(position)}
      durationLabel={formatClock(duration)}
      mode={session.mode}
      hasVideo={session.hasVideo}
      isSwitching={session.isSwitching}
      pendingMode={session.pendingMode}
      isMuted={isMuted}
      volume={volume}
      isLyricsVisible={isLyricsVisible}
      isHidden={isIdle && status === 'playing' && !isQueueOpen}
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
      cast={session.mode === 'video' ? <CastButton /> : undefined}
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
      onVolume={setVolume}
      onToggleLyrics={() => lyricsPrefsStore.getState().toggleVisible()}
      onMode={(mode) => void musicControls.setMode(mode)}
      onExit={toggleFullscreen}
    />,
    target
  )
}
