/**
 * QueueColumnView — the editable queue list, presentational.
 *
 * @module domains/player/components/QueueColumn/QueueColumnView
 * @remarks
 * One component for every container (side column, drawer, bottom sheet):
 * heading with the totals, the mode controls, then "Now playing",
 * "Up next" and "History" (shared-patterns 15.2). Upcoming rows
 * reorder by drag and by Alt+Up / Alt+Down, with an `aria-live` note.
 */
import { IconPlaylist } from '@tabler/icons-react'
import { useEffect, useRef } from 'react'
import { QueueControls } from './QueueControls'
import { QueueGroup } from './QueueGroup'
import type { UpNextCard } from './manga-rows'
import { QueueUpNextCard } from './QueueUpNextCard'
import type { QueueRowData, QueueRowEditing } from './QueueRow'
import { canAnimateScroll, scrollRowIntoView } from './scroll-current'
import { useQueueDrag } from './use-queue-drag'

/** Everything the column can do to the queue. */
export interface QueueActions {
  onSelect: (uid: string) => void
  onRemove: (uid: string) => void
  onPlayNext: (uid: string) => void
  /** Moves a row to an index among the upcoming rows. */
  onMove: (uid: string, upcomingIndex: number) => void
  onKeyMove: (uid: string, key: 'ArrowUp' | 'ArrowDown') => void
  onClear: () => void
  onClearHistory: () => void
  onShuffle: () => void
  onRepeat: () => void
  onCrossfade: (seconds: number) => void
}

/** Props of {@link QueueColumnView}. */
export interface QueueColumnViewProps {
  current?: QueueRowData
  upcoming: QueueRowData[]
  history: QueueRowData[]
  /** Right side of the heading, for example `9 items · 52 min`. */
  summary: string
  isShuffle: boolean
  repeat: 'off' | 'all' | 'one'
  /** Manga queues: the chapter that follows the one being read. */
  upNext?: UpNextCard
  /** Manga queues: the manga the chapters come from. */
  playingFrom?: string
  /** More items waiting to be queued, for example `Loading more as you watch · 310 more episodes`. */
  moreLabel?: string
  crossfadeSeconds: number
  canCrossfade: boolean
  /** Live-region text announcing a keyboard move. */
  announcement?: string
  actions: QueueActions
}

/** Queue list with its groups and controls. */
export function QueueColumnView(props: Readonly<QueueColumnViewProps>) {
  const { current, upcoming, history, actions } = props
  const listRef = useRef<HTMLUListElement>(null)
  const { drag, onGripDown } = useQueueDrag(listRef, actions.onMove)
  const scrollerRef = useRef<HTMLDivElement>(null)
  const currentUid = current?.uid
  // biome-ignore lint/correctness/useExhaustiveDependencies: runs on item change
  useEffect(() => {
    const scroller = scrollerRef.current
    const row = scroller?.querySelector<HTMLElement>('[aria-current="true"]')
    if (scroller && row) scrollRowIntoView(scroller, row, canAnimateScroll())
  }, [currentUid])
  const isEmpty = !current && upcoming.length === 0 && history.length === 0
  const editing = (index: number): QueueRowEditing => ({
    onRemove: actions.onRemove,
    onPlayNext: index === 0 ? undefined : actions.onPlayNext,
    onKeyMove: actions.onKeyMove,
    onGripDown,
  })
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4">
      <div className="flex items-baseline justify-between gap-3 border-b border-neutral-900 pb-2">
        <h2 className="font-heading text-sm font-normal tracking-[0.18em] uppercase">
          Queue
        </h2>
        <span className="font-label text-[10px] tracking-[0.2em] text-neutral-400 uppercase">
          {props.summary}
        </span>
      </div>
      <QueueControls
        isShuffle={props.isShuffle}
        repeat={props.repeat}
        crossfadeSeconds={props.crossfadeSeconds}
        canCrossfade={props.canCrossfade}
        onShuffle={actions.onShuffle}
        onRepeat={actions.onRepeat}
        onCrossfade={actions.onCrossfade}
      />
      {props.playingFrom ? (
        <span className="font-label self-start rounded-editorial border border-brand-700 px-2 py-1 text-[10px] tracking-[0.14em] text-brand-300 uppercase">
          Playing from · {props.playingFrom}
        </span>
      ) : null}
      <div
        ref={scrollerRef}
        data-queue-list
        className="scrollbar-plain flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto overscroll-contain pr-1"
      >
        {props.upNext ? (
          <QueueUpNextCard card={props.upNext} onSelect={actions.onSelect} />
        ) : null}
        {isEmpty ? (
          <div className="flex flex-col items-center gap-2.5 px-6 py-10 text-center text-neutral-300">
            <span className="grid size-14 place-items-center rounded-editorial border-2 border-dashed border-border-strong text-neutral-400">
              <IconPlaylist aria-hidden="true" className="size-6" />
            </span>
            <p className="text-sm">
              The queue is empty. Add songs to listen to them next.
            </p>
          </div>
        ) : (
          <>
            <QueueGroup
              title="Now playing"
              rows={current ? [current] : []}
              onSelect={actions.onSelect}
            />
            <QueueGroup
              title={`Up next · ${upcoming.length}`}
              rows={upcoming}
              onSelect={actions.onSelect}
              editing={editing}
              drag={drag}
              listRef={listRef}
              action={{ label: 'Clear', onClick: actions.onClear }}
            />
            <QueueGroup
              title={`History · ${history.length}`}
              rows={history}
              onSelect={actions.onSelect}
              action={{ label: 'Clear', onClick: actions.onClearHistory }}
            />
          </>
        )}
      </div>
      {props.moreLabel ? (
        <p className="font-label text-[10px] tracking-[0.2em] text-neutral-400 uppercase">
          {props.moreLabel}
        </p>
      ) : null}
      <p aria-live="polite" className="sr-only">
        {props.announcement}
      </p>
    </div>
  )
}
