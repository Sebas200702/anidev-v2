/**
 * KaraokeSheet — store-connected full-screen karaoke for phones.
 *
 * @module domains/player/components/KaraokeSheet/KaraokeSheet
 * @remarks
 * Mounted by the shell while the sheet is open and a track is current. Shows
 * the same lyric view the dock uses; a downward swipe on the header, the
 * close button and Escape close it.
 */
import { usePlayerStore } from '@player/stores/use-player-store'
import { selectCanNext } from '@player/stores/use-player-store/selectors'
import { dispatch } from '@player/commands'
import { LyricsStage } from '@player/components/LyricsStage'
import { playbackControls } from '@player/services/coordinator'
import {
  useCurrentItem,
  usePlaybackDuration,
  usePlaybackPosition,
  usePlaybackStatus,
} from '@player/stores/use-player-store'
import { playerStore } from '@player/stores/use-player-store/store'
import { formatClock } from '@player/utils/format-time'
import { getPositionAt } from '@player/utils/playback-position'
import { getSwipeAction } from '@player/utils/swipe'
import { type PointerEvent, useEffect, useRef } from 'react'
import { KaraokeSheetView } from './KaraokeSheetView'
import { closeKaraoke } from './open-karaoke'

/** Karaoke sheet of the current music item. */
export function KaraokeSheet() {
  const item = useCurrentItem()
  const canNext = usePlayerStore(selectCanNext)
  const status = usePlaybackStatus()
  const position = usePlaybackPosition()
  const duration = usePlaybackDuration()
  const start = useRef<{ x: number; y: number }>(undefined)
  const isMusic = item?.kind === 'music'

  useEffect(() => {
    if (!isMusic) closeKaraoke()
  }, [isMusic])

  if (!item || !isMusic) return null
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
    if (action === 'close') closeKaraoke()
  }
  return (
    <KaraokeSheetView
      title={item.title}
      artist={item.subtitle}
      status={status}
      position={position}
      duration={duration}
      positionLabel={formatClock(position)}
      durationLabel={formatClock(duration)}
      onClose={closeKaraoke}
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
      canNext={canNext}
      onPointerDown={onPointerDown}
      onPointerUp={onPointerUp}
    >
      <LyricsStage isFullscreen />
    </KaraokeSheetView>
  )
}
