/**
 * QueueGroup — one titled group of the queue list, presentational.
 *
 * @module domains/player/components/QueueColumn/QueueGroup
 * @remarks
 * While a row of the group is dragged, a dashed placeholder marks the slot
 * where it would land; the dragged row keeps its place in the markup (it is
 * `fixed`), so its DOM node is never moved.
 */
import { Fragment, type Ref } from 'react'
import { QueueRow, type QueueRowData, type QueueRowEditing } from './QueueRow'
import type { DragState } from './use-queue-drag'

/** Props of {@link QueueGroup}. */
export interface QueueGroupProps {
  title: string
  rows: QueueRowData[]
  onSelect: (uid: string) => void
  /** Editing hooks for the row at an index; omit for read-only groups. */
  editing?: (index: number) => QueueRowEditing | undefined
  drag?: DragState
  listRef?: Ref<HTMLUListElement>
  /** Text button at the right of the heading, for example "Clear". */
  action?: { label: string; onClick: (anchor: HTMLElement) => void }
  /** Classes of the section, e.g. its share of the column. */
  className?: string
  /** Classes of the box around the rows, e.g. its own scroll. */
  listClassName?: string
  scrollRef?: Ref<HTMLDivElement>
  /** Shown instead of rows when there are none; without it the group hides. */
  emptyText?: string
}

const dragVars = ({ rect }: DragState) =>
  ({
    '--x': `${rect.x}px`,
    '--y': `${rect.y}px`,
    '--w': `${rect.w}px`,
    '--dy': '0px',
  }) as never

/** Group of rows with an optional drag placeholder. */
export function QueueGroup({
  title,
  rows,
  onSelect,
  editing,
  drag,
  listRef,
  action,
  className,
  listClassName,
  scrollRef,
  emptyText,
}: Readonly<QueueGroupProps>) {
  const isEmpty = rows.length === 0
  if (isEmpty && !emptyText) return null
  const others = rows.filter((row) => row.uid !== drag?.uid)
  const slotUid = others[drag?.over ?? -1]?.uid
  const placeholder = drag ? (
    <li
      key="placeholder"
      aria-hidden="true"
      style={{ '--h': `${drag.rect.h}px` } as never}
      className="rounded-editorial border border-dashed border-brand-400 h-(--h)"
    />
  ) : null
  return (
    <section className={`flex min-h-0 flex-col gap-1 ${className ?? ''}`}>
      <div className="flex items-center justify-between gap-2">
        <h3 className="font-label text-10 tracking-[0.12em] text-neutral-400 uppercase">
          {title}
        </h3>
        {action && !isEmpty ? (
          <button
            type="button"
            onClick={(event) => action.onClick(event.currentTarget)}
            className="focus-visible:outline-focus font-label tap-target cursor-pointer rounded-editorial px-1.5 py-1 text-10 tracking-[0.06em] text-neutral-300 underline-offset-4 hover:text-neutral-50 hover:underline focus-visible:outline-2"
          >
            {action.label}
          </button>
        ) : null}
      </div>
      {isEmpty ? (
        <p className="rounded-editorial border border-dashed border-neutral-800 px-3 py-3 text-11 text-neutral-400">
          {emptyText}
        </p>
      ) : null}
      <div
        ref={scrollRef}
        className={`flex min-h-0 flex-col ${listClassName ?? ''}`}
      >
        <ul ref={listRef} className="flex flex-col">
          {rows.map((row, index) => (
            <Fragment key={row.uid}>
              {row.uid === slotUid ? placeholder : null}
              <QueueRow
                {...row}
                onSelect={onSelect}
                editing={editing?.(index)}
                dragStyle={row.uid === drag?.uid ? dragVars(drag) : undefined}
              />
            </Fragment>
          ))}
          {drag && slotUid === undefined ? placeholder : null}
        </ul>
      </div>
    </section>
  )
}
