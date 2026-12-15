/**
 * QueueColumnHeader — the queue heading with its totals, and the empty state.
 *
 * @module domains/player/components/QueueColumn/QueueColumnHeader
 */
import { IconPlaylist } from '@tabler/icons-react'

/** Props of {@link QueueColumnHeader}. */
export interface QueueColumnHeaderProps {
  /** Right side of the heading, for example `9 items · 52 min`. */
  summary: string
}

/** "Queue" heading with the summary on the right. */
export function QueueColumnHeader({
  summary,
}: Readonly<QueueColumnHeaderProps>) {
  return (
    <div className="flex items-baseline justify-between gap-3 border-b border-neutral-900 pb-2">
      <h2 className="font-heading text-sm font-normal tracking-[0.18em] uppercase">
        Queue
      </h2>
      <span className="font-label text-[10px] tracking-[0.2em] text-neutral-400 uppercase">
        {summary}
      </span>
    </div>
  )
}

/** Shown in place of the groups when the queue has nothing at all. */
export function QueueEmpty() {
  return (
    <div className="flex flex-col items-center gap-2.5 px-6 py-10 text-center text-neutral-300">
      <span className="grid size-14 place-items-center rounded-editorial border-2 border-dashed border-border-strong text-neutral-400">
        <IconPlaylist aria-hidden="true" className="size-6" />
      </span>
      <p className="text-sm">
        The queue is empty. Add songs to listen to them next.
      </p>
    </div>
  )
}
