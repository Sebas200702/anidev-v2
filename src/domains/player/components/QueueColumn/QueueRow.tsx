/**
 * QueueRow — generic row of the queue list, shared by every media kind.
 *
 * @module domains/player/components/QueueColumn/QueueRow
 * @remarks
 * A slim line: thumbnail, kind label and title; the current row has a brand
 * edge, history rows are dimmed. Upcoming rows add a drag grip and the "play next" and
 * "remove" actions (visible on hover, focus and touch; under a finger only
 * "remove", so the title keeps its room); Alt+Up / Alt+Down on
 * the row or the grip move it. While dragged the row leaves the flow
 * (`fixed`) and a placeholder holds its slot.
 */
import {
  IconGripVertical,
  IconPlayerTrackNext,
  IconX,
} from '@tabler/icons-react'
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
  /** Drawn at the end of the row, for example who added it. */
  badge?: ReactNode
}

/** Editing hooks a row receives when it belongs to the upcoming group. */
export interface QueueRowEditing {
  /** Absent when this person may not take it out. */
  onRemove?: (uid: string) => void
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

const REVEAL =
  'opacity-0 transition-opacity group-hover/row:opacity-100 group-focus-within/row:opacity-100 pointer-coarse:opacity-100'
const ICON_BUTTON =
  'focus-visible:outline-focus grid size-9 shrink-0 cursor-pointer place-items-center rounded-editorial text-neutral-300 hover:bg-veil/10 hover:text-neutral-50 focus-visible:outline-2 focus-visible:-outline-offset-2'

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
      className="group/row relative data-dragging:fixed data-dragging:top-(--y) data-dragging:left-(--x) data-dragging:z-40 data-dragging:w-(--w) data-dragging:translate-y-(--dy) data-dragging:shadow-lift"
    >
      <div
        className={`flex items-center gap-0.5 rounded-editorial border border-transparent py-1 pr-0.5 pl-1.5 transition-colors hover:bg-veil/5 group-data-dragging/row:border-brand-400 group-data-dragging/row:bg-surface-overlay ${
          isCurrent ? 'border-l-brand-300 bg-brand-300/10' : ''
        } ${isHistory ? 'opacity-70' : ''}`}
      >
        {editing?.onGripDown ? (
          <button
            type="button"
            data-queue-grip
            aria-label={`Reorder ${title}`}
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
          aria-label={isCurrent ? undefined : `Play ${title}`}
          onClick={() => onSelect(uid)}
          onKeyDown={onKeyDown}
          className="focus-visible:outline-focus flex min-w-0 flex-1 cursor-pointer items-center gap-2.5 rounded-editorial text-left focus-visible:outline-2 focus-visible:outline-offset-2"
        >
          <QueueThumb kind={kind} artworkUrl={artworkUrl} />
          <span className="flex min-w-0 flex-col gap-0.5">
            <span
              className={`font-label truncate text-10 tracking-[0.06em] ${
                isCurrent ? 'text-brand-300' : 'text-neutral-400'
              }`}
            >
              {label}
            </span>
            <span className="truncate text-13 leading-tight text-neutral-50">
              {title}
            </span>
          </span>
        </button>
        {badge}
        {editing?.onRemove ? (
          <span
            className={`bg-surface-overlay pointer-coarse:bg-transparent absolute inset-y-px right-px flex items-center rounded-editorial pointer-coarse:static ${REVEAL}`}
          >
            {editing.onPlayNext ? (
              <button
                type="button"
                aria-label={`Play ${title} next`}
                className={`${ICON_BUTTON} pointer-coarse:hidden`}
                onClick={() => editing.onPlayNext?.(uid)}
              >
                <IconPlayerTrackNext aria-hidden="true" className="size-4" />
              </button>
            ) : null}
            <button
              type="button"
              aria-label={`Remove ${title} from queue`}
              className={ICON_BUTTON}
              onClick={() => editing.onRemove?.(uid)}
            >
              <IconX aria-hidden="true" className="size-4" />
            </button>
          </span>
        ) : null}
      </div>
    </li>
  )
}
