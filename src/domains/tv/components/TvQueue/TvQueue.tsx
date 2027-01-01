/**
 * TvQueue — what plays next; pressing one goes straight to it.
 *
 * @module domains/tv/components/TvQueue/TvQueue
 * @remarks There is no reordering: that needs a pointer, or too many presses.
 */
import {
  selectUpcomingUids,
  usePlayerStore,
} from '@player/stores/use-player-store'
import { clientText } from '@shared/i18n/translate/client'
import { useEffect, useRef } from 'react'
import { useShallow } from 'zustand/react/shallow'

export interface TvQueueProps {
  /** What happens when nothing is lined up. */
  emptyText: string
  onPick: (uid: string) => void
  onClose: () => void
}

/** Entries drawn: more than that nobody scrolls with a remote. */
const LIMIT = 30

export function TvQueue({
  emptyText,
  onPick,
  onClose,
}: Readonly<TvQueueProps>) {
  const ref = useRef<HTMLElement>(null)
  const items = usePlayerStore(
    useShallow((state) =>
      selectUpcomingUids(state)
        .slice(0, LIMIT)
        .map((uid) => state.queue.items[uid])
    )
  )
  useEffect(() => {
    ref.current?.querySelector('button')?.focus({ preventScroll: true })
  }, [])
  return (
    <section
      ref={ref}
      aria-label={clientText('Up next')}
      data-tv-trap
      className="bg-surface/95 border-border pointer-events-auto absolute inset-y-0 right-0 flex w-100 flex-col gap-3 border-l px-6 py-(--tv-safe-y)"
    >
      <h2 className="font-heading text-22 px-2 font-bold">
        {clientText('Up next')}
      </h2>
      <div
        data-tv-zone="column"
        className="no-scrollbar flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto p-2"
      >
        {items.length === 0 ? (
          <p className="text-15 pb-3 text-neutral-300">{emptyText}</p>
        ) : null}
        {items.map((item) => (
          <button
            key={item.uid}
            type="button"
            onClick={() => onPick(item.uid)}
            className="rounded-editorial focus:text-surface text-15 shrink-0 cursor-pointer px-3 py-2 text-left text-neutral-200 focus:bg-neutral-50"
          >
            <span className="block truncate font-semibold">{item.title}</span>
            <span className="text-13 block truncate">{item.subtitle}</span>
          </button>
        ))}
        <button
          type="button"
          onClick={onClose}
          className="button-secondary shrink-0 self-start"
        >
          {clientText('Close')}
        </button>
      </div>
    </section>
  )
}
