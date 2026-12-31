/**
 * TrailerFullscreenBar — store-connected compact bar for a fullscreen trailer.
 *
 * @module domains/player/components/TrailerFullscreenBar/TrailerFullscreenBar
 * @remarks
 * Portaled into the media layer's overlay slot, so it is inside the
 * fullscreen element. It hides after 3 s without pointer movement while the
 * trailer plays and stays visible when paused. Touch screens get
 * {@link TouchControls}; while the poster shows, its own play is the center.
 */
import { clientText } from '@shared/i18n/translate/client'
import { toggleFullscreen } from '@player/components/MediaShell/browser'
import { playbackControls } from '@player/services/coordinator'
import { FullscreenQueuePanel } from '@player/components/EpisodeFullscreenBar/FullscreenQueuePanel'
import { useControlsIdle } from '@player/components/MusicFullscreenBar/use-idle'
import { QueueColumn } from '@player/components/QueueColumn'
import {
  TOUCH_BUTTON,
  TOUCH_ICON,
  TouchControls,
  useIsTouch,
} from '@player/components/TouchControls'
import { useSettingsAside } from '@player/services/settings-aside'
import {
  useCurrentItem,
  usePlaybackDuration,
  usePlaybackPosition,
  usePlaybackStatus,
  usePlayerStore,
} from '@player/stores/use-player-store'
import { playerStore } from '@player/stores/use-player-store/store'
import { formatClock, formatDuration } from '@player/utils/format-time'
import { buildYouTubeWatchUrl } from '@player/utils/trailer-item'
import { IconExternalLink } from '@tabler/icons-react'
import { useState } from 'react'
import { createPortal } from 'react-dom'
import { TrailerFullscreenBarView } from './TrailerFullscreenBarView'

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
  const isIdle = useControlsIdle()
  const isTouch = useIsTouch()
  const isSettingsOpen = useSettingsAside((state) => state.isOpen)
  const [isQueueOpen, setIsQueueOpen] = useState(false)

  if (item?.kind !== 'trailer') return null
  const youtubeUrl = buildYouTubeWatchUrl(item.payload.youtubeId, position)
  const toggleQueue = () => setIsQueueOpen((isOpen) => !isOpen)
  const queuePanel = isQueueOpen ? (
    <FullscreenQueuePanel onClose={() => setIsQueueOpen(false)}>
      <QueueColumn />
    </FullscreenQueuePanel>
  ) : null
  if (isTouch)
    return createPortal(
      <TouchControls
        title={item.title}
        status={status}
        position={position}
        duration={duration}
        isMuted={isMuted}
        onToggleMute={toggleMute}
        actions={
          <a
            href={youtubeUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={clientText('Open on YouTube')}
            className={TOUCH_BUTTON}
          >
            <IconExternalLink {...TOUCH_ICON} />
          </a>
        }
        isHeld={isSettingsOpen}
        hasOwnCenter={status !== 'playing'}
        isQueueOpen={isQueueOpen}
        onQueue={toggleQueue}
        queuePanel={queuePanel}
        onToggle={playbackControls.toggle}
        onSeek={playbackControls.seek}
        onExit={toggleFullscreen}
      />,
      target
    )
  return createPortal(
    <TrailerFullscreenBarView
      status={status}
      position={position}
      duration={duration}
      positionLabel={formatClock(position)}
      durationLabel={formatDuration(duration)}
      isMuted={isMuted}
      youtubeUrl={youtubeUrl}
      isHidden={
        isIdle && status === 'playing' && !isSettingsOpen && !isQueueOpen
      }
      isQueueOpen={isQueueOpen}
      onQueue={toggleQueue}
      queuePanel={queuePanel}
      onToggle={playbackControls.toggle}
      onSeek={playbackControls.seek}
      onToggleMute={toggleMute}
      onFullscreen={toggleFullscreen}
    />,
    target
  )
}
