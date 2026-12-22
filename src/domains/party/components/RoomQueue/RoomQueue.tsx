/**
 * RoomQueue — what plays, what comes next and who added each thing.
 *
 * @module domains/party/components/RoomQueue/RoomQueue
 * @remarks
 * Rows offer only what the person may do or ask for: a grip to reorder, a
 * cross to take something out (always on their own). Pressing a row picks it.
 */
import { RULES_MODAL_ID } from '@party/components/RoomHeader'
import {
  act,
  levelOf,
  permissionsOf,
  selectMe,
  takeOut,
  usePartySession,
} from '@party/session'
import {
  QueueGroup,
  type QueueRowEditing,
  useQueueDrag,
} from '@player/components/QueueColumn'
import { getKeyboardTarget } from '@player/utils/queue-reorder'
import { IconPlus } from '@tabler/icons-react'
import { useCallback, useMemo, useRef } from 'react'
import { useRoomRows } from './use-room-rows'
import { WhatYouCanDo } from './WhatYouCanDo'

const pick = (uid: string) =>
  act('pick', { type: 'setCurrent', payload: { uid } })

export function RoomQueue() {
  const { current, upcoming, played } = useRoomRows()
  const me = usePartySession(selectMe)
  const items = usePartySession((state) => state.items)
  const rolePermissions = usePartySession((state) => state.rolePermissions)
  const canOrder = usePartySession(
    (state) => levelOf(state, 'order') !== 'block'
  )
  const canRemove = usePartySession(
    (state) => levelOf(state, 'remove') !== 'block'
  )
  const levels = useMemo(
    () => me && permissionsOf(me, { rolePermissions }),
    [me, rolePermissions]
  )
  const offset = played.length + (current ? 1 : 0)
  const move = useCallback(
    (uid: string, index: number) =>
      act('order', { type: 'move', payload: { uid, toIndex: offset + index } }),
    [offset]
  )
  const listRef = useRef<HTMLUListElement>(null)
  const { drag, onGripDown } = useQueueDrag(listRef, move)
  const editing = (index: number): QueueRowEditing => ({
    ...((canRemove || items[upcoming[index].uid]?.addedBy === me?.userId) && {
      onRemove: takeOut,
    }),
    ...(canOrder && {
      onGripDown,
      onKeyMove(uid, key) {
        const target = getKeyboardTarget(index, upcoming.length, key)
        if (target !== undefined) move(uid, target)
      },
    }),
  })
  const isHost = me?.role === 'host'
  const isLimited =
    levels && Object.values(levels).some((level) => level !== 'allow')
  return (
    <div className="scrollbar-plain -mr-2 flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto pr-2 max-lg:max-h-[70dvh]">
      {levels && isLimited ? <WhatYouCanDo levels={levels} /> : null}
      <QueueGroup
        title="Now playing"
        rows={current ? [current] : []}
        onSelect={pick}
        className="shrink-0"
      />
      <QueueGroup
        title={`Up next · ${upcoming.length}`}
        rows={upcoming}
        onSelect={pick}
        editing={editing}
        drag={drag}
        listRef={listRef}
        className="shrink-0"
        emptyText="Nothing after this. Add something for everyone."
        action={
          canRemove
            ? {
                label: 'Clear',
                onClick: () => act('remove', { type: 'clear' }),
              }
            : undefined
        }
      />
      {levels?.add === 'block' ? null : (
        <button
          type="button"
          data-quick-search-open
          className="button-ghost min-h-11 shrink-0"
        >
          <IconPlus aria-hidden="true" className="size-4" />
          Add to queue
        </button>
      )}
      {isHost ? (
        <button
          type="button"
          data-modal-open={RULES_MODAL_ID}
          className="text-editorial-ink focus-visible:outline-focus min-h-10 w-fit shrink-0 cursor-pointer text-13 underline underline-offset-4 focus-visible:outline-2"
        >
          Change who can do what
        </button>
      ) : null}
      <QueueGroup
        title={`Played · ${played.length}`}
        rows={played}
        onSelect={pick}
        className="shrink-0"
      />
    </div>
  )
}
