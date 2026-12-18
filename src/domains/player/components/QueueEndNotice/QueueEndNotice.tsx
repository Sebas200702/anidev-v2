/**
 * QueueEndNotice — "Next season" notice before the sequel starts.
 *
 * @module domains/player/components/QueueEndNotice/QueueEndNotice
 * @remarks
 * Connected to the pending sequel and to "Wait before an episode". The
 * countdown ending or Play now queues the sequel; Cancel or Escape stops.
 */
import {
  cancelPendingNext,
  getPendingNext,
  playPendingNext,
  subscribePendingNext,
} from '@player/services/queue-end'
import { usePlayerStore } from '@player/stores/use-player-store'
import { useEffect, useSyncExternalStore } from 'react'
import { useCountdown } from '@player/components/EpisodeOverlay/use-countdown'
import { NextSeasonCard } from './NextSeasonCard'

/** Props of {@link QueueEndNotice}. */
export interface QueueEndNoticeProps {
  /** The host shows only the notices of its own kind. */
  kind: 'episode' | 'manga'
}

/** The countdown and card of a sequel that is waiting. */
function PendingNotice({ title }: Readonly<{ title: string }>) {
  const waitSeconds = usePlayerStore((state) => state.prefs.queue.waitSeconds)
  const count = useCountdown(
    Math.max(waitSeconds, 1) * 1000,
    true,
    playPendingNext
  )
  useEffect(() => {
    if (waitSeconds === 0) playPendingNext()
  }, [waitSeconds])
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') cancelPendingNext()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
  return (
    <NextSeasonCard
      title={title}
      seconds={count.seconds}
      remaining={count.remaining}
      waitSeconds={waitSeconds}
      onPlay={playPendingNext}
      onCancel={cancelPendingNext}
    />
  )
}

/** The pending sequel, or nothing. */
export function QueueEndNotice({ kind }: Readonly<QueueEndNoticeProps>) {
  const pending = useSyncExternalStore(
    subscribePendingNext,
    getPendingNext,
    () => undefined
  )
  // Leaving the player drops a sequel nobody confirmed.
  useEffect(
    () => () => {
      if (getPendingNext()?.kind === kind) cancelPendingNext()
    },
    [kind]
  )
  if (pending?.kind !== kind) return null
  return <PendingNotice title={pending.title} />
}
