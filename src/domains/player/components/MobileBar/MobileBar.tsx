/**
 * MobileBar — store-connected bottom bar for small screens.
 *
 * @module domains/player/components/MobileBar/MobileBar
 * @remarks
 * Shown while the layer is in `mini` mode (CSS hides it from `md`, where the
 * floating card takes over). Swipe down closes the player, swipe up opens the
 * item's page.
 */
import { useCastLabel } from '@player/cast/state'
import { clientText } from '@shared/i18n/translate/client'
import { useIsMusicBusy } from '@player/components/music-mode-toggle'
import { useMusicSession } from '@player/engines/audio/session'
import { playerStore } from '@player/stores/use-player-store/store'
import { closePlayer, dispatch } from '@player/commands'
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
import { getItemRoute } from '@player/utils/item-route'
import { stepMangaPage } from '@player/utils/manga-item'
import { formatPageCounter, getMiniVariant } from '@player/utils/mini-variant'
import { getSwipeAction } from '@player/utils/swipe'
import { type PointerEvent, useRef } from 'react'
import { useLyricLine } from '@player/components/MiniPlayer/use-lyric-line'
import { goToRoute } from './go-to-route'
import { MobileBarView } from './MobileBarView'
import { getThumb } from './thumb'

const getProgress = (
  position: number,
  duration: number,
  isReader: boolean
): number => {
  if (duration <= 0) return 0
  const offset = isReader ? 1 : 0
  return Math.min((position + offset) / duration, 1)
}

/** Bottom bar with the current item. */
export function MobileBar() {
  const mode = usePlayerStore((state) => state.ui.layerMode)
  const item = useCurrentItem()
  const status = usePlaybackStatus()
  const position = usePlaybackPosition()
  const duration = usePlaybackDuration()
  const isBusy = useIsMusicBusy()
  const roomHref = useRoomSession((state) => state.room?.href)
  const isVideoMode = useMusicSession((state) => state.mode === 'video')
  const start = useRef<{ x: number; y: number }>(undefined)
  const lyricLine = useLyricLine(
    mode === 'mini' && item?.kind === 'music',
    'bar'
  )
  const castLabel = useCastLabel()
  if (mode !== 'mini' || !item) return null

  const route = roomHref ?? getItemRoute(item)
  const expand = route ? () => void goToRoute(route) : undefined
  const variant = getMiniVariant(item.kind)
  const isReader = variant === 'reader'
  const counter = formatPageCounter(position, duration)
  const subtitle = isReader
    ? [item.subtitle, counter].filter(Boolean).join(' · ')
    : item.subtitle
  const stepPage = (delta: number) =>
    playbackControls.seek(
      stepMangaPage(
        playerStore.getState().playback.positionAt.position,
        delta,
        duration
      )
    )
  const onPointerDown = (event: PointerEvent) => {
    start.current = { x: event.clientX, y: event.clientY }
  }
  const onPointerUp = (event: PointerEvent) => {
    const origin = start.current
    start.current = undefined
    if (!origin) return
    const action = getSwipeAction(
      event.clientX - origin.x,
      event.clientY - origin.y
    )
    if (action === 'close') void closePlayer()
    else if (action === 'expand') expand?.()
  }
  return (
    <MobileBarView
      banner={<RoomStrip />}
      title={item.title}
      subtitle={castLabel ?? subtitle}
      lyricLine={lyricLine}
      artworkUrl={item.artworkUrl}
      thumb={getThumb(item, isVideoMode)}
      variant={variant}
      status={status}
      isBusy={isBusy && item.kind === 'music'}
      progress={getProgress(position, duration, isReader)}
      onToggle={playbackControls.toggle}
      onPrevious={() => stepPage(-1)}
      onNext={() =>
        isReader ? stepPage(1) : dispatch({ type: 'next', reason: 'user' })
      }
      onQueue={openQueue}
      onClose={(anchor) => void closePlayer(anchor)}
      closeLabel={roomHref ? clientText('Leave the party') : undefined}
      onExpand={expand}
      onPointerDown={onPointerDown}
      onPointerUp={onPointerUp}
    />
  )
}
