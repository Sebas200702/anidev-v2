/**
 * QueueRow — generic row of the queue list, shared by every media kind.
 *
 * @module domains/player/components/QueueColumn/QueueRow
 * @remarks
 * Thumbnail, kind label and title; the current row is highlighted, history
 * rows are dimmed. Read-only in this phase: reordering arrives with the
 * queue panel.
 */
import { IconMusic } from '@tabler/icons-react'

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

/** Props of {@link QueueRow}. */
export interface QueueRowProps extends QueueRowData {
  onSelect: (uid: string) => void
}

/** One queue entry. */
export function QueueRow({
  uid,
  title,
  label,
  artworkUrl,
  isCurrent = false,
  isHistory = false,
  onSelect,
}: QueueRowProps) {
  return (
    <li data-queue-row={uid}>
      <button
        type="button"
        aria-current={isCurrent ? 'true' : undefined}
        aria-label={isCurrent ? undefined : `Reproducir ${title}`}
        onClick={() => onSelect(uid)}
        className={`focus-visible:outline-focus flex w-full cursor-pointer items-center gap-3 rounded-editorial border p-2 text-left transition-colors hover:bg-white/5 focus-visible:outline-2 focus-visible:-outline-offset-2 ${
          isCurrent ? 'border-neutral-700 bg-white/5' : 'border-neutral-900'
        } ${isHistory ? 'opacity-70' : ''}`}
      >
        <span className="bg-surface-raised relative grid size-[54px] shrink-0 place-items-center overflow-hidden rounded-editorial">
          {artworkUrl ? (
            <img src={artworkUrl} alt="" className="size-full object-cover" />
          ) : (
            <IconMusic aria-hidden="true" className="size-5 text-neutral-400" />
          )}
        </span>
        <span className="flex min-w-0 flex-col gap-1">
          <span
            className={`font-label truncate text-[11px] tracking-[0.16em] uppercase ${
              isCurrent ? 'text-editorial-ink' : 'text-neutral-400'
            }`}
          >
            {label}
          </span>
          <span className="truncate text-sm text-neutral-200">{title}</span>
        </span>
      </button>
    </li>
  )
}
