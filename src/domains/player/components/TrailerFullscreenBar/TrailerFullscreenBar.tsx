/**
 * TrailerFullscreenBar — store-connected compact bar for a fullscreen trailer.
 *
 * @module domains/player/components/TrailerFullscreenBar/TrailerFullscreenBar
 * @remarks
 * Portaled into the media layer's overlay slot, so it is inside the
 * fullscreen element. It hides after 3 s without pointer movement while the
 * trailer plays and stays visible when paused.
 */
import { toggleFullscreen } from '@player/components/MediaShell/browser'
import { playbackControls } from '@player/services/coordinator'
import { FullscreenQueuePanel } from '@player/components/EpisodeFullscreenBar/FullscreenQueuePanel'
import { QueueColumn } from '@player/components/QueueColumn'
import { useSettingsAside } from '@player/services/settings-aside'
import {
  useCurrentItem,
  usePlaybackDuration,
  usePlaybackPosition,
  usePlaybackStatus,
  usePlayerStore,
} from '@player/stores/use-player-store'
import { playerStore } from '@player/stores/use-player-store/store'
import { formatClock } from '@player/utils/format-time'
import { buildYouTubeWatchUrl } from '@player/utils/trailer-item'
import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { TrailerFullscreenBarView } from './TrailerFullscreenBarView'

const IDLE_MS = 3000

/** Props of {@link TrailerFullscreenBar}. */
export interface TrailerFullscreenBarProps {
  target: HTMLElement
}

const toggleMute = () =>
  playerStore.setState((state) => ({
    prefs: { ...state.prefs, isMuted: !state.prefs.isMuted },
  }))

/** Compact bar over the fullscreen trailer. */
export function TrailerFullscreenBar({ target }: TrailerFullscreenBarProps) {
  const item = useCurrentItem()
  const status = usePlaybackStatus()
  const position = usePlaybackPosition()
  const duration = usePlaybackDuration()
  const isMuted = usePlayerStore((state) => state.prefs.isMuted)
  const [isIdle, setIsIdle] = useState(false)
  const isSettingsOpen = useSettingsAside((state) => state.isOpen)
  const [isQueueOpen, setIsQueueOpen] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  useEffect(() => {
    const wake = () => {
      setIsIdle(false)
      clearTimeout(timer.current)
      timer.current = setTimeout(() => setIsIdle(true), IDLE_MS)
    }
    wake()
    document.addEventListener('pointermove', wake)
    document.addEventListener('keydown', wake)
    return () => {
      clearTimeout(timer.current)
      document.removeEventListener('pointermove', wake)
      document.removeEventListener('keydown', wake)
    }
  }, [])

  if (item?.kind !== 'trailer') return null
  return createPortal(
    <TrailerFullscreenBarView
      status={status}
      position={position}
      duration={duration}
      positionLabel={formatClock(position)}
      durationLabel={formatClock(duration)}
      isMuted={isMuted}
      youtubeUrl={buildYouTubeWatchUrl(item.payload.youtubeId, position)}
      isHidden={
        isIdle && status === 'playing' && !isSettingsOpen && !isQueueOpen
      }
      isQueueOpen={isQueueOpen}
      onQueue={() => setIsQueueOpen((isOpen) => !isOpen)}
      queuePanel={
        isQueueOpen ? (
          <FullscreenQueuePanel onClose={() => setIsQueueOpen(false)}>
            <QueueColumn />
          </FullscreenQueuePanel>
        ) : null
      }
      onToggle={playbackControls.toggle}
      onSeek={playbackControls.seek}
      onToggleMute={toggleMute}
      onFullscreen={toggleFullscreen}
    />,
    target
  )
}
