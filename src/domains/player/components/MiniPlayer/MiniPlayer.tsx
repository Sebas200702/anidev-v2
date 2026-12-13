/**
 * MiniPlayer — store-connected floating card.
 *
 * @module domains/player/components/MiniPlayer/MiniPlayer
 * @remarks
 * Visible only while the media layer is in `mini` mode, that is, while the
 * current item's dock is not on the page. Draggable (see `useMiniDrag`),
 * resizable from its corner (see `useMiniResize`); from `md` down the bottom
 * bar replaces it.
 */
import { dispatch } from '@player/commands'
import { openQueue } from '@player/components/QueueDrawer'
import { playbackControls } from '@player/services/coordinator'
import {
  useCurrentItem,
  usePlaybackDuration,
  usePlaybackPosition,
  usePlaybackStatus,
  usePlayerStore,
} from '@player/stores/use-player-store'
import { playerStore } from '@player/stores/use-player-store/store'
import { getItemRoute } from '@player/utils/item-route'
import { getPositionAt } from '@player/utils/playback-position'
import { formatClock } from '@player/utils/format-time'
import { useRef } from 'react'
import { goToRoute } from '../MobileBar/go-to-route'
import { MiniPlayerView } from './MiniPlayerView'
import { useLyricLine } from './use-lyric-line'
import { useMiniDrag } from './use-mini-drag'
import { useMiniResize } from './use-mini-resize'
import { useToolbarLift } from './use-toolbar-lift'

const formatPage = (value: number) =>
  String(Math.max(0, value)).padStart(3, '0')

/** Floating card with the current item's controls. */
export function MiniPlayer() {
  const mode = usePlayerStore((state) => state.ui.layerMode)
  const item = useCurrentItem()
  const status = usePlaybackStatus()
  const position = usePlaybackPosition()
  const duration = usePlaybackDuration()
  const width = usePlayerStore((state) => state.prefs.mini.width)
  const cardRef = useRef<HTMLDivElement>(null)
  const isVisible = mode === 'mini' && item !== undefined
  const { onKeyDown, announcement } = useMiniDrag(cardRef, isVisible)
  const resize = useMiniResize(cardRef)
  useToolbarLift(cardRef, isVisible)
  const lyricLine = useLyricLine(isVisible && item?.kind === 'music', 'card')
  if (!isVisible || !item) return null

  const route = getItemRoute(item)
  const isManga = item.kind === 'manga'
  const seekPage = (delta: number) =>
    playbackControls.seek(
      Math.max(
        0,
        getPositionAt(playerStore.getState().playback, Date.now()) + delta
      )
    )
  return (
    <MiniPlayerView
      cardRef={cardRef}
      title={item.title}
      subtitle={item.subtitle}
      lyricLine={lyricLine}
      artworkUrl={item.artworkUrl}
      width={width}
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
      onQueue={openQueue}
      onExpand={route ? () => void goToRoute(route) : undefined}
      onToggleSize={resize.onToggleSize}
      onResizeDown={resize.onResizeDown}
      onResizeKeyDown={resize.onResizeKeyDown}
    />
  )
}
