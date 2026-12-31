/**
 * QueueColumnHeader — the queue heading with its totals, and the empty state.
 *
 * @module domains/player/components/QueueColumn/QueueColumnHeader
 */
import { clientText } from '@shared/i18n/translate/client'
import { IconPlaylist } from '@tabler/icons-react'
import type { ReactNode } from 'react'

/** Props of {@link QueueColumnHeader}. */
export interface QueueColumnHeaderProps {
  /** Mode buttons, at the right end of the line. */
  children?: ReactNode
  /** Totals next to the heading, for example `9 items · 52 min`. */
  summary: string
}

/** One line: "Queue", its totals and the mode buttons. */
export function QueueColumnHeader({
  summary,
  children,
}: Readonly<QueueColumnHeaderProps>) {
  return (
    <div
      data-queue-head
      className="flex h-12 shrink-0 items-center gap-2.5 border-b border-border"
    >
      <h2 className="font-heading text-13 font-bold tracking-[0.08em] text-neutral-50 uppercase">
        {clientText('Queue')}
      </h2>
      <span className="font-label min-w-0 flex-1 truncate text-10 tracking-[0.06em] text-neutral-400">
        {summary}
      </span>
      {children}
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
        {clientText('The queue is empty. Add songs to listen to them next.')}
      </p>
    </div>
  )
}
