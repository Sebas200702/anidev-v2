/**
 * MiniPlayer — store-connected floating card.
 *
 * @module domains/player/components/MiniPlayer/MiniPlayer
 * @remarks
 * Visible only while the media layer is in `mini` mode, that is, while the
 * current item's dock is not on the page. Draggable (see `useMiniDrag`).
 */
import { dispatch } from '@player/commands'
import { playbackControls } from '@player/services/coordinator'
import {
  useCurrentItem,
  usePlaybackDuration,
  usePlaybackPosition,
  usePlaybackStatus,
  usePlayerStore,
} from '@player/stores/use-player-store'
import { playerStore } from '@player/stores/use-player-store/store'
import { getPositionAt } from '@player/utils/playback-position'
import { formatClock } from '@player/utils/format-time'
import { useRef } from 'react'
import { MiniPlayerView } from './MiniPlayerView'
import { useMiniDrag } from './use-mini-drag'

const focusQueue = () => {
  const column = document.querySelector<HTMLElement>('[data-player-queue]')
  column?.scrollIntoView({ block: 'center' })
  column?.focus({ preventScroll: true })
}

const formatPage = (value: number) =>
  String(Math.max(0, value)).padStart(3, '0')

/** Floating card with the current item's controls. */
export function MiniPlayer() {
  const mode = usePlayerStore((state) => state.ui.layerMode)
  const item = useCurrentItem()
  const status = usePlaybackStatus()
  const position = usePlaybackPosition()
  const duration = usePlaybackDuration()
  const cardRef = useRef<HTMLDivElement>(null)
  const isVisible = mode === 'mini' && item !== undefined
  const { onKeyDown, announcement } = useMiniDrag(cardRef, isVisible)
  if (!isVisible || !item) return null

  const isManga = item.kind === 'manga'
  const seekPage = (delta: number) =>
    playbackControls.seek(
      Math.max(
        0,
        getPositionAt(playerStore.getState().playback, Date.now()) + delta
      )
    )
  const hasQueueColumn = document.querySelector('[data-player-queue]') !== null
  return (
    <MiniPlayerView
      cardRef={cardRef}
      title={item.title}
      subtitle={item.subtitle}
      artworkUrl={item.artworkUrl}
      status={status}
      progress={duration > 0 ? Math.min(position / duration, 1) : 0}
      positionLabel={isManga ? formatPage(position + 1) : formatClock(position)}
      durationLabel={isManga ? formatPage(duration) : formatClock(duration)}
      announcement={announcement}
      onKeyDown={onKeyDown}
      onToggle={playbackControls.toggle}
      onPrevious={() =>
        isManga
          ? seekPage(-1)
          : dispatch({
              type: 'previous',
              positionSeconds: getPositionAt(
                playerStore.getState().playback,
                Date.now()
              ),
            })
      }
      onNext={() =>
        isManga ? seekPage(1) : dispatch({ type: 'next', reason: 'user' })
      }
      onClose={() => dispatch({ type: 'clear' })}
      onQueue={hasQueueColumn ? focusQueue : undefined}
    />
  )
}
