/**
 * MobileBar — store-connected bottom bar for small screens.
 *
 * @module domains/player/components/MobileBar/MobileBar
 * @remarks
 * Shown while the layer is in `mini` mode (CSS hides it from `md`, where the
 * floating card takes over). Swipe down closes the player, swipe up opens the
 * item's page.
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
import type { MediaItem } from '@player/types'
import { getItemRoute } from '@player/utils/item-route'
import { getSwipeAction } from '@player/utils/swipe'
import { type PointerEvent, useRef } from 'react'
import { useLyricLine } from '../MiniPlayer/use-lyric-line'
import { goToRoute } from './go-to-route'
import { type BarThumb, MobileBarView } from './MobileBarView'

const getThumb = (item: MediaItem): BarThumb => {
  if (item.kind === 'manga') return 'portrait'
  const isVideo = item.kind !== 'music' || item.payload.mode === 'video'
  return isVideo ? 'video' : 'square'
}

/** Bottom bar with the current item. */
export function MobileBar() {
  const mode = usePlayerStore((state) => state.ui.layerMode)
  const item = useCurrentItem()
  const status = usePlaybackStatus()
  const position = usePlaybackPosition()
  const duration = usePlaybackDuration()
  const start = useRef<{ x: number; y: number }>(undefined)
  const lyricLine = useLyricLine(
    mode === 'mini' && item?.kind === 'music',
    'bar'
  )
  if (mode !== 'mini' || !item) return null

  const route = getItemRoute(item)
  const expand = route ? () => void goToRoute(route) : undefined
  const close = () => dispatch({ type: 'clear' })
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
    if (action === 'close') close()
    else if (action === 'expand') expand?.()
  }
  return (
    <MobileBarView
      title={item.title}
      subtitle={item.subtitle}
      lyricLine={lyricLine}
      artworkUrl={item.artworkUrl}
      thumb={getThumb(item)}
      status={status}
      progress={duration > 0 ? Math.min(position / duration, 1) : 0}
      onToggle={playbackControls.toggle}
      onNext={() => dispatch({ type: 'next', reason: 'user' })}
      onQueue={openQueue}
      onClose={close}
      onExpand={expand}
      onPointerDown={onPointerDown}
      onPointerUp={onPointerUp}
    />
  )
}
