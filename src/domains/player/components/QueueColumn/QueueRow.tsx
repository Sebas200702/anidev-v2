/**
 * QueueRow — generic row of the queue list, shared by every media kind.
 *
 * @module domains/player/components/QueueColumn/QueueRow
 * @remarks
 * Thumbnail, kind label and title; the current row is highlighted, history
 * rows are dimmed. Upcoming rows add a drag grip and the "play next" and
 * "remove" actions (visible on hover, focus and touch); Alt+Up / Alt+Down on
 * the row or the grip move it. While dragged the row leaves the flow
 * (`fixed`) and a placeholder holds its slot.
 */
import {
  IconGripVertical,
  IconMusic,
  IconPlayerTrackNext,
  IconX,
} from '@tabler/icons-react'
import type { CSSProperties, KeyboardEvent, PointerEvent } from 'react'

/** Display data of one row. */
export interface QueueRowData {
  uid: string
  title: string
  /** Kind label, for example `TEMA · YOASOBI`. */
  label: string
  artworkUrl?: string
  isCurrent?: boolean
  isHistory?: boolean
}

/** Editing hooks a row receives when it belongs to the upcoming group. */
export interface QueueRowEditing {
  onRemove: (uid: string) => void
  /** Absent when the row is already the next one. */
  onPlayNext?: (uid: string) => void
  onKeyMove: (uid: string, key: 'ArrowUp' | 'ArrowDown') => void
  onGripDown: (event: PointerEvent<HTMLElement>, uid: string) => void
}

/** Props of {@link QueueRow}. */
export interface QueueRowProps extends QueueRowData {
  onSelect: (uid: string) => void
  editing?: QueueRowEditing
  /** Geometry of the dragged row, as CSS variables. */
  dragStyle?: CSSProperties
}

const REVEAL =
  'opacity-0 transition-opacity group-hover/row:opacity-100 group-focus-within/row:opacity-100 pointer-coarse:opacity-100'
const ICON_BUTTON =
  'focus-visible:outline-focus grid size-9 shrink-0 cursor-pointer place-items-center rounded-editorial text-neutral-300 hover:bg-white/10 hover:text-neutral-50 focus-visible:outline-2 focus-visible:-outline-offset-2'

/** One queue entry. */
export function QueueRow({
  uid,
  title,
  label,
  artworkUrl,
  isCurrent = false,
  isHistory = false,
  onSelect,
  editing,
  dragStyle,
}: QueueRowProps) {
  const onKeyDown = (event: KeyboardEvent) => {
    if (!editing || !event.altKey) return
    if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return
    event.preventDefault()
    editing.onKeyMove(uid, event.key)
  }
  return (
    <li
      data-queue-row={uid}
      data-preview-card={isCurrent ? undefined : ''}
      data-dragging={dragStyle ? '' : undefined}
      style={dragStyle}
      className="group/row relative data-dragging:fixed data-dragging:top-(--y) data-dragging:left-(--x) data-dragging:z-40 data-dragging:w-(--w) data-dragging:translate-y-(--dy) data-dragging:shadow-lift"
    >
      <div
        className={`bg-surface-raised flex items-center gap-1 rounded-editorial border p-2 transition-colors group-data-dragging/row:border-brand-400 ${
          isCurrent ? 'border-neutral-700 bg-white/5' : 'border-neutral-900'
        } ${isHistory ? 'opacity-70' : ''}`}
      >
        {editing ? (
          <button
            type="button"
            data-queue-grip
            aria-label={`Reordenar ${title}`}
            onPointerDown={(event) => editing.onGripDown(event, uid)}
            onKeyDown={onKeyDown}
            className={`${ICON_BUTTON} -ml-1 w-6 cursor-grab touch-none active:cursor-grabbing ${REVEAL}`}
          >
            <IconGripVertical aria-hidden="true" className="size-4" />
          </button>
        ) : null}
        <button
          type="button"
          aria-current={isCurrent ? 'true' : undefined}
          aria-label={isCurrent ? undefined : `Reproducir ${title}`}
          onClick={() => onSelect(uid)}
          onKeyDown={onKeyDown}
          className="focus-visible:outline-focus flex min-w-0 flex-1 cursor-pointer items-center gap-3 rounded-editorial text-left focus-visible:outline-2 focus-visible:outline-offset-2"
        >
          <span className="bg-surface relative grid size-[54px] shrink-0 place-items-center overflow-hidden rounded-editorial">
            {artworkUrl ? (
              <img src={artworkUrl} alt="" className="size-full object-cover" />
            ) : (
              <IconMusic
                aria-hidden="true"
                className="size-5 text-neutral-400"
              />
            )}
          </span>
          <span className="flex min-w-0 flex-col gap-1">
            <span
              className={`font-label truncate text-[11px] tracking-[0.16em] uppercase ${
                isCurrent ? 'text-brand-300' : 'text-neutral-400'
              }`}
            >
              {label}
            </span>
            <span className="truncate text-sm text-neutral-200">{title}</span>
          </span>
        </button>
        {editing ? (
          <span className={`flex shrink-0 ${REVEAL}`}>
            {editing.onPlayNext ? (
              <button
                type="button"
                aria-label={`Reproducir ${title} a continuación`}
                className={ICON_BUTTON}
                onClick={() => editing.onPlayNext?.(uid)}
              >
                <IconPlayerTrackNext aria-hidden="true" className="size-5" />
              </button>
            ) : null}
            <button
              type="button"
              aria-label={`Quitar ${title} de la cola`}
              className={ICON_BUTTON}
              onClick={() => editing.onRemove(uid)}
            >
              <IconX aria-hidden="true" className="size-5" />
            </button>
          </span>
        ) : null}
      </div>
    </li>
  )
}
