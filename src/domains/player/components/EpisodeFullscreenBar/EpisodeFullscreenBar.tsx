/**
 * EpisodeFullscreenBar — store-connected compact bar for fullscreen.
 *
 * @module domains/player/components/EpisodeFullscreenBar/EpisodeFullscreenBar
 * @remarks
 * Portaled into the media layer's overlay slot, so it is inside the
 * fullscreen element. It hides after 3 s without pointer movement while the
 * episode plays and stays visible when paused, while the queue or the
 * settings aside is open, or when a control has focus.
 */
import { CastButton } from '@player/components/CastButton'
import {
  type EpisodeDockLinks,
  useBarModel,
} from '@player/components/EpisodeDockBar'
import { QueueColumn } from '@player/components/QueueColumn'
import { useSettingsAside } from '@player/services/settings-aside'
import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { EpisodeFullscreenBarView } from './EpisodeFullscreenBarView'
import { FullscreenQueuePanel } from './FullscreenQueuePanel'

const IDLE_MS = 3000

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
  const [isIdle, setIsIdle] = useState(false)
  const [isQueueOpen, setIsQueueOpen] = useState(false)
  const isSettingsOpen = useSettingsAside((state) => state.isOpen)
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

  if (!model) return null
  const isHidden =
    isIdle && model.status === 'playing' && !isQueueOpen && !isSettingsOpen
  return createPortal(
    <EpisodeFullscreenBarView
      {...model}
      cast={<CastButton />}
      isHidden={isHidden}
      isQueueOpen={isQueueOpen}
      onQueue={() => setIsQueueOpen((isOpen) => !isOpen)}
      queuePanel={
        isQueueOpen ? (
          <FullscreenQueuePanel onClose={() => setIsQueueOpen(false)}>
            <QueueColumn />
          </FullscreenQueuePanel>
        ) : null
      }
    />,
    target
  )
}
