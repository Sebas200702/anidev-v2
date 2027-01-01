/**
 * EpisodeFullscreenBar — store-connected compact bar for fullscreen.
 *
 * @module domains/player/components/EpisodeFullscreenBar/EpisodeFullscreenBar
 * @remarks
 * Portaled into the media layer's overlay slot, so it is inside the
 * fullscreen element. It hides after 3 s without pointer movement while the
 * episode plays and stays visible when paused, while the queue or the
 * settings aside is open. Touch screens get {@link TouchControls} instead:
 * the same model, spread over the picture.
 */
import { CastButton } from '@player/components/CastButton'
import {
  type EpisodeDockLinks,
  useBarModel,
} from '@player/components/EpisodeDockBar'
import { useControlsIdle } from '@player/components/MusicFullscreenBar/use-idle'
import { useIsPictureAway } from '@player/components/PictureAway'
import { QueueColumn } from '@player/components/QueueColumn'
import { TouchControls, useIsTouch } from '@player/components/TouchControls'
import { useEpisodeSession } from '@player/engines/episode/session'
import { useSettingsAside } from '@player/services/settings-aside'
import { useState } from 'react'
import { createPortal } from 'react-dom'
import { EpisodeFullscreenBarView } from './EpisodeFullscreenBarView'
import { FullscreenQueuePanel } from './FullscreenQueuePanel'

/** Props of {@link EpisodeFullscreenBar}. */
export interface EpisodeFullscreenBarProps {
  target: HTMLElement
  links?: EpisodeDockLinks
}

/** Compact bar over the fullscreen picture. */
export function EpisodeFullscreenBar({
  target,
  links,
}: EpisodeFullscreenBarProps) {
  const model = useBarModel(links)
  const isIdle = useControlsIdle()
  const isTouch = useIsTouch()
  const isAsking = useEpisodeSession((state) => state.resume.prompt === 'ask')
  const [isQueueOpen, setIsQueueOpen] = useState(false)
  const isPictureAway = useIsPictureAway()
  const isSettingsOpen = useSettingsAside((state) => state.isOpen)

  if (!model) return null
  const isHidden =
    isIdle && model.status === 'playing' && !isQueueOpen && !isSettingsOpen
  const toggleQueue = () => setIsQueueOpen((isOpen) => !isOpen)
  const queuePanel = isQueueOpen ? (
    <FullscreenQueuePanel onClose={() => setIsQueueOpen(false)}>
      <QueueColumn />
    </FullscreenQueuePanel>
  ) : null
  if (isTouch)
    return createPortal(
      <TouchControls
        {...model}
        title={model.headline}
        actions={<CastButton />}
        isHeld={isSettingsOpen || isPictureAway}
        hasOwnCenter={
          isPictureAway ||
          isAsking ||
          model.status === 'loading' ||
          model.status === 'error'
        }
        isQueueOpen={isQueueOpen}
        onQueue={toggleQueue}
        queuePanel={queuePanel}
        onExit={model.onFullscreen}
      />,
      target
    )
  return createPortal(
    <EpisodeFullscreenBarView
      {...model}
      cast={<CastButton />}
      isHidden={isHidden}
      isQueueOpen={isQueueOpen}
      onQueue={toggleQueue}
      queuePanel={queuePanel}
    />,
    target
  )
}
