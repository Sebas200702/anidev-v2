/**
 * QueueColumnView — the editable queue list, presentational.
 *
 * @module domains/player/components/QueueColumn/QueueColumnView
 * @remarks
 * One component for every container (side column, drawer, bottom sheet):
 * heading with the totals, the mode controls, then "Reproduciendo",
 * "A continuación" and "Historial" (shared-patterns 15.2). Upcoming rows
 * reorder by drag and by Alt+Up / Alt+Down, with an `aria-live` note.
 */
import { useRef } from 'react'
import { QueueControls } from './QueueControls'
import { QueueGroup } from './QueueGroup'
import type { QueueRowData, QueueRowEditing } from './QueueRow'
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
  /** Right side of the heading, for example `9 ítems · 52 min`. */
  summary: string
  isShuffle: boolean
  repeat: 'off' | 'all' | 'one'
  crossfadeSeconds: number
  canCrossfade: boolean
  /** Live-region text announcing a keyboard move. */
  announcement?: string
  actions: QueueActions
}

/** Queue list with its groups and controls. */
export function QueueColumnView(props: QueueColumnViewProps) {
  const { current, upcoming, history, actions } = props
  const listRef = useRef<HTMLUListElement>(null)
  const { drag, onGripDown } = useQueueDrag(listRef, actions.onMove)
  const isEmpty = !current && upcoming.length === 0 && history.length === 0
  const editing = (index: number): QueueRowEditing => ({
    onRemove: actions.onRemove,
    onPlayNext: index === 0 ? undefined : actions.onPlayNext,
    onKeyMove: actions.onKeyMove,
    onGripDown,
  })
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-baseline justify-between gap-3 border-b border-neutral-900 pb-2">
        <h2 className="font-heading text-sm tracking-[0.18em] uppercase">
          Cola
        </h2>
        <span className="font-label text-[11px] text-neutral-400">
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
      {isEmpty ? (
        <p className="text-on-surface-muted text-sm">
          La cola está vacía. Agrega canciones para escucharlas a continuación.
        </p>
      ) : (
        <>
          <QueueGroup
            title="Reproduciendo"
            rows={current ? [current] : []}
            onSelect={actions.onSelect}
          />
          <QueueGroup
            title={`A continuación · ${upcoming.length}`}
            rows={upcoming}
            onSelect={actions.onSelect}
            editing={editing}
            drag={drag}
            listRef={listRef}
            action={{ label: 'Vaciar', onClick: actions.onClear }}
          />
          <QueueGroup
            title={`Historial · ${history.length}`}
            rows={history}
            onSelect={actions.onSelect}
            action={{ label: 'Limpiar', onClick: actions.onClearHistory }}
          />
        </>
      )}
      <p aria-live="polite" className="sr-only">
        {props.announcement}
      </p>
    </div>
  )
}
