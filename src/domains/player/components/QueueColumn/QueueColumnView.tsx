/**
 * QueueColumnView — the editable queue list, presentational.
 *
 * @module domains/player/components/QueueColumn/QueueColumnView
 * @remarks
 * One component for every container (side column, drawer, bottom sheet):
 * one heading line with the totals and the mode buttons, then "Now playing",
 * "Up next" and "History" (shared-patterns 15.2). Upcoming rows
 * reorder by drag and by Alt+Up / Alt+Down, with an `aria-live` note.
 */
import { useEffect, useRef } from 'react'
import { QueueColumnHeader, QueueEmpty } from './QueueColumnHeader'
import { QueueCrossfade, QueueModes, SaveButton } from './QueueControls'
import { QueueGroup } from './QueueGroup'
import type { QueueRowData, QueueRowEditing } from './QueueRow'
import { useQueueDrag } from './use-queue-drag'
import type { SaveAsPlaylist } from './use-save-as-playlist'

/** Everything the column can do to the queue. */
export interface QueueActions {
  onSelect: (uid: string) => void
  onRemove: (uid: string) => void
  onPlayNext: (uid: string) => void
  /** Moves a row to an index among the upcoming rows. */
  onMove: (uid: string, upcomingIndex: number) => void
  onKeyMove: (uid: string, key: 'ArrowUp' | 'ArrowDown') => void
  /** `anchor`: the button the question points at. */
  onClear: (anchor?: HTMLElement) => void
  onClearHistory: (anchor?: HTMLElement) => void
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
  /** Manga queues: the manga the chapters come from. */
  playingFrom?: string
  /** More items waiting to be queued, for example `Loading more as you watch · 310 more episodes`. */
  moreLabel?: string
  crossfadeSeconds: number
  canCrossfade: boolean
  /** Live-region text announcing a keyboard move. */
  announcement?: string
  actions: QueueActions
  /** "Save as playlist"; absent where the queue cannot be saved. */
  playlist?: SaveAsPlaylist
}

/** Up next and History each scroll on their own, 3 : 2 of the column.
 * History keeps its share even while empty: the server cannot know it (it
 * lives in the browser), and a share that appeared on hydration would jump. */
const SHARE = { upcoming: 'flex-[3_1_0%]', history: 'flex-[2_1_0%]' }
const LIST_SCROLL = 'scrollbar-plain overflow-y-auto pr-1'

/** Queue list with its groups and controls. */
export function QueueColumnView(props: Readonly<QueueColumnViewProps>) {
  const { current, upcoming, history, actions } = props
  const listRef = useRef<HTMLUListElement>(null)
  const { drag, onGripDown } = useQueueDrag(listRef, actions.onMove)
  const scrollerRef = useRef<HTMLDivElement>(null)
  const currentUid = current?.uid
  // biome-ignore lint/correctness/useExhaustiveDependencies: runs on item change
  useEffect(() => {
    // Now playing sits above the lists; a new item starts Up next at its top.
    scrollerRef.current?.scrollTo({ top: 0 })
  }, [currentUid])
  const isEmpty = !current && upcoming.length === 0 && history.length === 0
  const editing = (index: number): QueueRowEditing => ({
    onRemove: actions.onRemove,
    onPlayNext: index === 0 ? undefined : actions.onPlayNext,
    onKeyMove: actions.onKeyMove,
    onGripDown,
  })
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3">
      <QueueColumnHeader summary={props.summary}>
        {props.playlist?.canSave ? (
          <SaveButton playlist={props.playlist} />
        ) : null}
        <QueueModes
          isShuffle={props.isShuffle}
          repeat={props.repeat}
          onShuffle={actions.onShuffle}
          onRepeat={actions.onRepeat}
        />
      </QueueColumnHeader>
      {props.canCrossfade ? (
        <QueueCrossfade
          crossfadeSeconds={props.crossfadeSeconds}
          onCrossfade={actions.onCrossfade}
        />
      ) : null}
      {props.playingFrom ? (
        <span className="font-label truncate text-10 tracking-[0.06em] text-brand-300">
          Playing from · {props.playingFrom}
        </span>
      ) : null}
      <div data-queue-list className="flex min-h-0 flex-1 flex-col gap-3">
        {isEmpty ? (
          <QueueEmpty />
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
              scrollRef={scrollerRef}
              action={{ label: 'Clear', onClick: actions.onClear }}
              className={SHARE.upcoming}
              listClassName={LIST_SCROLL}
            />
            <QueueGroup
              title={`History · ${history.length}`}
              rows={history}
              onSelect={actions.onSelect}
              action={{ label: 'Clear', onClick: actions.onClearHistory }}
              className={SHARE.history}
              listClassName={LIST_SCROLL}
              emptyText="What you play shows up here."
            />
          </>
        )}
      </div>
      {props.moreLabel ? (
        <p className="font-label text-10 tracking-[0.2em] text-neutral-400 uppercase">
          {props.moreLabel}
        </p>
      ) : null}
      <p aria-live="polite" className="sr-only">
        {props.announcement}
      </p>
    </div>
  )
}
