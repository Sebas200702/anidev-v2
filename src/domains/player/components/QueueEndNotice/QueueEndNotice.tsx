/**
 * QueueEndNotice — "Next season" notice before the sequel starts.
 *
 * @module domains/player/components/QueueEndNotice/QueueEndNotice
 * @remarks
 * Connected to the pending sequel and to "Wait before an episode". The
 * countdown ending or Play now queues the sequel; Cancel or Escape stops.
 * A notice with `timing` follows the playhead and its owner plays it.
 */
import {
  cancelPendingNext,
  clearPendingNext,
  getPendingNext,
  type PendingNext,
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
function PendingNotice({
  title,
  imageUrl,
  timing,
}: Readonly<{
  title: string
  imageUrl?: string
  timing?: NonNullable<PendingNext['timing']>
}>) {
  const waitSeconds = usePlayerStore((state) => state.prefs.queue.waitSeconds)
  const count = useCountdown(
    Math.max(waitSeconds, 1) * 1000,
    timing === undefined,
    playPendingNext
  )
  useEffect(() => {
    if (waitSeconds === 0 && timing === undefined) playPendingNext()
  }, [waitSeconds, timing])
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
      imageUrl={imageUrl}
      seconds={timing?.seconds ?? count.seconds}
      remaining={timing?.remaining ?? count.remaining}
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
      if (getPendingNext()?.kind === kind) clearPendingNext()
    },
    [kind]
  )
  if (pending?.kind !== kind) return null
  return (
    <PendingNotice
      title={pending.title}
      imageUrl={pending.items[0]?.artworkUrl}
      timing={pending.timing}
    />
  )
}
