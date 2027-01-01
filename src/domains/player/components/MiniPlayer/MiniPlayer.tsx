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
import { shownSubtitle } from '@player/utils/shown-subtitle'
import { useCastLabel } from '@player/cast/state'
import { clientText } from '@shared/i18n/translate/client'
import { selectCanNext } from '@player/stores/use-player-store/selectors'
import { closePlayer, dispatch } from '@player/commands'
import { SEEK_SHORT_SECONDS } from '@player/constants'
import { openQueue } from '@player/components/QueueDrawer/open-queue'
import { RoomStrip } from '@player/components/RoomStrip'
import { useRoomSession } from '@player/services/room-session'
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
import { stepMangaPage } from '@player/utils/manga-item'
import { formatPageCounter } from '@player/utils/mini-variant'
import { getPositionAt } from '@player/utils/playback-position'
import { formatClock, formatDuration } from '@player/utils/format-time'
import { useRef } from 'react'
import {
  ConnectedMusicModeButton,
  useIsMusicBusy,
} from '@player/components/music-mode-toggle'
import { goToRoute } from '@player/components/MobileBar/go-to-route'
import { MiniMangaView } from './MiniMangaView'
import { MiniPlayerView } from './MiniPlayerView'
import { useLyricLine } from './use-lyric-line'
import { useMiniDrag } from './use-mini-drag'
import { useMiniResize } from './use-mini-resize'
import { useToolbarLift } from './use-toolbar-lift'

/** Floating card with the current item's controls. */
export function MiniPlayer() {
  const mode = usePlayerStore((state) => state.ui.layerMode)
  const canNext = usePlayerStore(selectCanNext)
  const item = useCurrentItem()
  const status = usePlaybackStatus()
  const position = usePlaybackPosition()
  const duration = usePlaybackDuration()
  const width = usePlayerStore((state) => state.prefs.mini.width)
  const isBusy = useIsMusicBusy()
  const roomHref = useRoomSession((state) => state.room?.href)
  const locked = useRoomSession((state) => state.locked)
  const cardRef = useRef<HTMLDivElement>(null)
  const isVisible = mode === 'mini' && item !== undefined
  const { announcement } = useMiniDrag(cardRef, isVisible)
  const resize = useMiniResize(cardRef)
  useToolbarLift(cardRef, isVisible)
  const lyricLine = useLyricLine(isVisible && item?.kind === 'music', 'card')
  const castLabel = useCastLabel()
  if (!isVisible || !item) return null

  const route = roomHref ?? getItemRoute(item)
  const onClose = (anchor: HTMLElement) => void closePlayer(anchor)
  const closeLabel = roomHref ? clientText('Leave the party') : undefined
  const onExpand = route ? () => void goToRoute(route) : undefined
  if (item.kind === 'manga') {
    const stepPage = (delta: number) =>
      playbackControls.seek(
        stepMangaPage(
          playerStore.getState().playback.positionAt.position,
          delta,
          duration
        )
      )
    return (
      <MiniMangaView
        cardRef={cardRef}
        title={item.title}
        subtitle={shownSubtitle(item)}
        artworkUrl={item.artworkUrl}
        pageCounter={formatPageCounter(position, duration)}
        progress={duration > 0 ? Math.min((position + 1) / duration, 1) : 0}
        announcement={announcement}
        onPreviousPage={() => stepPage(-1)}
        onNextPage={() => stepPage(1)}
        onClose={onClose}
        closeLabel={closeLabel}
        onExpand={onExpand}
      />
    )
  }
  const seekBy = (delta: number) =>
    playbackControls.seek(
      Math.min(
        Math.max(
          0,
          getPositionAt(playerStore.getState().playback, Date.now()) + delta
        ),
        duration > 0 ? duration : Number.POSITIVE_INFINITY
      )
    )
  return (
    <MiniPlayerView
      banner={<RoomStrip />}
      locked={locked}
      cardRef={cardRef}
      title={item.title}
      subtitle={castLabel ?? shownSubtitle(item)}
      lyricLine={lyricLine}
      artworkUrl={item.artworkUrl}
      width={width}
      status={status}
      isBusy={isBusy && item.kind === 'music'}
      modeToggle={
        item.kind === 'music' ? <ConnectedMusicModeButton /> : undefined
      }
      progress={duration > 0 ? Math.min(position / duration, 1) : 0}
      positionLabel={formatClock(position)}
      durationLabel={formatDuration(duration)}
      announcement={announcement}
      onToggle={playbackControls.toggle}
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
      onSeek={(fraction) => playbackControls.seek(fraction * duration)}
      onSeekBy={(direction) => seekBy(direction * SEEK_SHORT_SECONDS)}
      onClose={onClose}
      closeLabel={closeLabel}
      onQueue={openQueue}
      onExpand={onExpand}
      onToggleSize={resize.onToggleSize}
      onResizeDown={resize.onResizeDown}
      onResizeKeyDown={resize.onResizeKeyDown}
    />
  )
}
