/**
 * QueueRow — generic row of the queue list, shared by every media kind.
 *
 * @module domains/player/components/QueueColumn/QueueRow
 * @remarks
 * The neutral row (`card-row.css`): thumbnail, title and kind label; the
 * current row has a brand edge and title, history rows are dimmed. Upcoming rows add a drag grip and the "play next" and
 * "remove" actions (visible on hover, focus and touch; under a finger only
 * "remove", so the title keeps its room); Alt+Up / Alt+Down on
 * the row or the grip move it. While dragged the row leaves the flow
 * (`fixed`) and a placeholder holds its slot.
 */
import { clientText } from '@shared/i18n/translate/client'
import { IconGripVertical } from '@tabler/icons-react'
import { ICON_BUTTON, QueueRowActions, REVEAL } from './QueueRowActions'
import { QueueThumb } from './QueueThumb'
import type {
  CSSProperties,
  KeyboardEvent,
  PointerEvent,
  ReactNode,
} from 'react'
import type { MediaKind } from '@player/types'

/** Display data of one row. */
export interface QueueRowData {
  uid: string
  title: string
  /** Kind label, for example `TEMA · YOASOBI`. */
  label: string
  /** Defaults to `music` (fixtures omit it). */
  kind?: MediaKind
  artworkUrl?: string
  isCurrent?: boolean
  isHistory?: boolean
  /** Part of the automatic row: plays after the viewer's own. */
  isAuto?: boolean
  /** Drawn at the end of the row, for example who added it. */
  badge?: ReactNode
}

/** Editing hooks a row receives when it belongs to the upcoming group. */
export interface QueueRowEditing {
  /** Absent when this person may not take it out. */
  onRemove?: (uid: string, anchor?: HTMLElement) => void
  /** Absent when the row is already the next one. */
  onPlayNext?: (uid: string) => void
  onKeyMove?: (uid: string, key: 'ArrowUp' | 'ArrowDown') => void
  /** Absent when this person may not reorder. */
  onGripDown?: (event: PointerEvent<HTMLElement>, uid: string) => void
}

/** Props of {@link QueueRow}. */
export interface QueueRowProps extends QueueRowData {
  onSelect: (uid: string) => void
  editing?: QueueRowEditing
  /** Geometry of the dragged row, as CSS variables. */
  dragStyle?: CSSProperties
}

/** One queue entry. */
export function QueueRow({
  uid,
  title,
  label,
  kind = 'music',
  artworkUrl,
  isCurrent = false,
  isHistory = false,
  badge,
  onSelect,
  editing,
  dragStyle,
}: Readonly<QueueRowProps>) {
  const onKeyDown = (event: KeyboardEvent) => {
    if (!editing?.onKeyMove || !event.altKey) return
    if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return
    event.preventDefault()
    editing.onKeyMove(uid, event.key)
  }
  return (
    <li
      data-queue-row={uid}
      data-dragging={dragStyle ? '' : undefined}
      style={dragStyle}
      className="group/row data-dragging:shadow-lift relative data-dragging:fixed data-dragging:top-(--y) data-dragging:left-(--x) data-dragging:z-40 data-dragging:w-(--w) data-dragging:translate-y-(--dy)"
    >
      <div
        data-state={isCurrent ? 'current' : undefined}
        className={`card-row group-data-dragging/row:border-brand-400 group-data-dragging/row:bg-surface-overlay border border-transparent py-1 pr-0.5 pl-1.5 ${isHistory ? 'opacity-70' : ''}`}
      >
        {editing?.onGripDown ? (
          <button
            type="button"
            data-queue-grip
            aria-label={clientText('Reorder {title}', { title })}
            onPointerDown={(event) => editing.onGripDown?.(event, uid)}
            onKeyDown={onKeyDown}
            className={`${ICON_BUTTON} -ml-1.5 w-6! cursor-grab touch-none active:cursor-grabbing ${REVEAL}`}
          >
            <IconGripVertical aria-hidden="true" className="size-4" />
          </button>
        ) : null}
        <button
          type="button"
          aria-current={isCurrent ? 'true' : undefined}
          aria-label={
            isCurrent ? undefined : clientText('Play {title}', { title })
          }
          onClick={() => onSelect(uid)}
          onKeyDown={onKeyDown}
          className="focus-visible:outline-focus rounded-editorial flex min-w-0 flex-1 cursor-pointer items-center gap-2.5 text-left focus-visible:outline-2 focus-visible:outline-offset-2"
        >
          <QueueThumb kind={kind} artworkUrl={artworkUrl} />
          <span className="flex min-w-0 flex-col gap-0.5">
            <span className="card-title line-clamp-2">{title}</span>
            <span className="card-meta">{label}</span>
          </span>
        </button>
        {badge}
        {editing?.onRemove ? (
          <QueueRowActions uid={uid} title={title} editing={editing} />
        ) : null}
      </div>
    </li>
  )
}
