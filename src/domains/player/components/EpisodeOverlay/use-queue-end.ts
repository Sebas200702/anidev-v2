/**
 * Applies "When nothing is left" around the end of the last episode.
 *
 * @module domains/player/components/EpisodeOverlay/use-queue-end
 * @remarks
 * Only when no next episode exists and nothing waits in the queue. With
 * "Next season" the sequel is looked up ahead of time and announced before the
 * episode ends (see `queueEndWindowStart`), so it starts the moment the video
 * ends. Cancelling the notice means the player just stops at the end. Any other
 * choice, or no sequel, runs when the end is seen here (not on mounting into
 * the last episode's end).
 */
import { dispatch } from '@player/commands'
import type { EpisodeDockLinks } from '@player/components/EpisodeDockBar'
import {
  clearPendingNext,
  findSequel,
  playPendingNext,
  runQueueEnd,
  schedulePendingNext,
} from '@player/services/queue-end'
import { useRoomSession } from '@player/services/room-session'
import { useCurrentItem, usePlayerStore } from '@player/stores/use-player-store'
import { selectUpcomingUids } from '@player/stores/use-player-store/selectors'
import type { PlaybackStatus } from '@player/types'
import {
  queueEndCountdown,
  queueEndWindowStart,
  SEQUEL_LOOKAHEAD_S,
  type WindowChapter,
} from '@player/utils/queue-end-window'
import { useEffect, useRef, useState } from 'react'

type Sequel = Awaited<ReturnType<typeof findSequel>>

export const useEpisodeQueueEnd = (
  links: EpisodeDockLinks,
  status: PlaybackStatus,
  position = 0,
  duration = 0,
  chapters: readonly WindowChapter[] = []
): void => {
  const item = useCurrentItem()
  const uid = item?.uid
  const isRoom = useRoomSession((state) => state.room !== null)
  const ownChoice = usePlayerStore((state) => state.prefs.queue.onEnd)
  // A room stops by itself: its queue belongs to everyone.
  const onEnd = isRoom ? 'stop' : ownChoice
  const waitSeconds = usePlayerStore((state) => state.prefs.queue.waitSeconds)
  const upcoming = usePlayerStore((state) => selectUpcomingUids(state).length)
  const isLast = links.nextHref === undefined && upcoming === 0
  const isSeason = isLast && onEnd === 'next' && item?.kind === 'episode'
  const start = queueEndWindowStart(duration, waitSeconds, chapters)
  const lookFrom = (start ?? duration) - SEQUEL_LOOKAHEAD_S
  const isLookingUp = isSeason && duration > 0 && position >= lookFrom
  const [found, setFound] = useState<{ uid: string; sequel: Sequel }>()
  const asked = useRef<string | undefined>(undefined)
  const cancelled = useRef<string | undefined>(undefined)
  const isShown = useRef(false)
  const sequel = found && found.uid === uid ? found.sequel : undefined
  const isLookedUp = found?.uid === uid

  // The sequel is looked up once, a little before the notice.
  useEffect(() => {
    if (!isLookingUp || !item || asked.current === item.uid) return
    asked.current = item.uid
    const forUid = item.uid
    void findSequel(item).then((result) =>
      setFound({ uid: forUid, sequel: result })
    )
  }, [isLookingUp, item])

  const hasJustEnded = useRef(status === 'ended')
  // biome-ignore lint/correctness/useExhaustiveDependencies: fires on the end, once
  useEffect(() => {
    const justEnded = status === 'ended' && !hasJustEnded.current
    hasJustEnded.current = status === 'ended'
    if (!justEnded || !isLast || !item) return
    if (isSeason && sequel) {
      if (cancelled.current === item.uid) return clearPendingNext()
      schedulePendingNext(
        { ...sequel, send: dispatch },
        { seconds: 0, remaining: 0 }
      )
      isShown.current = false
      return playPendingNext()
    }
    // A sequel known not to exist falls back without asking again.
    void runQueueEnd(isSeason && isLookedUp ? 'similar' : onEnd, item)
  }, [status])

  // The notice follows the playhead: it hides when seeking back out of it.
  const isInWindow =
    isSeason &&
    sequel !== undefined &&
    start !== undefined &&
    status !== 'ended' &&
    position >= start &&
    cancelled.current !== uid
  useEffect(() => {
    if (!isInWindow || !sequel || start === undefined) {
      if (isShown.current) clearPendingNext()
      isShown.current = false
      return
    }
    isShown.current = true
    schedulePendingNext(
      {
        ...sequel,
        send: dispatch,
        onCancel: () => {
          cancelled.current = uid
          isShown.current = false
        },
      },
      queueEndCountdown(position, duration, start)
    )
  }, [isInWindow, sequel, start, position, duration, uid])
}
