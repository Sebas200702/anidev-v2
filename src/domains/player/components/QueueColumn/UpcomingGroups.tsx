/**
 * UpcomingGroups — the viewer's row and the automatic one after it.
 *
 * @module domains/player/components/QueueColumn/UpcomingGroups
 * @remarks The automatic row holds the episodes and chapters the player lined
 * up, in their own order: it can be trimmed, not reordered.
 */
import { clientText } from '@shared/i18n/translate/client'
import type { Ref } from 'react'
import { QueueGroup } from './QueueGroup'
import type { QueueRowData, QueueRowEditing } from './QueueRow'
import type { QueueActions } from './column-types'
import type { DragState } from './use-queue-drag'

export const LIST_SCROLL = 'scrollbar-plain overflow-y-auto pr-1'
const SHARE = 'flex-[3_1_0%]'

interface UpcomingGroupsProps {
  rows: QueueRowData[]
  actions: QueueActions
  editing: (index: number) => QueueRowEditing
  drag?: DragState
  listRef: Ref<HTMLUListElement>
  scrollRef: Ref<HTMLDivElement>
}

export function UpcomingGroups(props: Readonly<UpcomingGroupsProps>) {
  const { rows, actions } = props
  const own = rows.filter((row) => !row.isAuto)
  const auto = rows.filter((row) => row.isAuto)
  const clear = { label: clientText('Clear'), onClick: actions.onClear }
  return (
    <>
      <QueueGroup
        title={clientText('Up next · {value}', { value: own.length })}
        rows={own}
        onSelect={actions.onSelect}
        editing={props.editing}
        drag={props.drag}
        listRef={props.listRef}
        scrollRef={props.scrollRef}
        action={clear}
        className={auto.length > 0 ? 'max-h-2/5 shrink-0' : SHARE}
        listClassName={LIST_SCROLL}
      />
      <QueueGroup
        title={clientText('Then, in order · {value}', { value: auto.length })}
        rows={auto}
        onSelect={actions.onSelect}
        editing={() => ({ onRemove: actions.onRemove })}
        action={own.length === 0 ? clear : undefined}
        className={SHARE}
        listClassName={LIST_SCROLL}
      />
    </>
  )
}
