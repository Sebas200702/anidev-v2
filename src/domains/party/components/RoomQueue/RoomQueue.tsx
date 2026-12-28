/**
 * RoomQueue — what plays, what comes next and who added each thing.
 *
 * @module domains/party/components/RoomQueue/RoomQueue
 * @remarks
 * Rows offer only what the person may do or ask for: a grip to reorder, a
 * cross to take something out (always on their own). Pressing a row picks it.
 */
import { RulesButton } from '@party/components/RulesButton'
import {
  act,
  clearRoomQueue,
  levelOf,
  permissionsOf,
  removeRoomItem,
  selectMe,
  usePartySession,
} from '@party/session'
import { describeRules } from '@party/utils/describe-rules'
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
import { clientText } from '@shared/i18n/translate/client'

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
      onRemove: removeRoomItem,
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
  const members = usePartySession((state) => state.members)
  const djs = members
    .filter(({ role }) => role === 'dj')
    .map(({ name }) => name)
  const isLimited =
    levels && Object.values(levels).some((level) => level !== 'allow')
  return (
    <div className="scrollbar-plain -mr-2 flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto pr-2 md:max-lg:max-h-[70dvh]">
      {levels && isLimited ? (
        <WhatYouCanDo
          levels={levels}
          runners={members
            .filter(({ role }) => role !== 'listener')
            .toSorted((a, b) => (a.tone ?? 0) - (b.tone ?? 0))}
        />
      ) : null}
      <QueueGroup
        title={clientText('Now playing')}
        rows={current ? [current] : []}
        onSelect={pick}
        className="shrink-0"
      />
      <QueueGroup
        title={clientText('Up next · {count}', { count: upcoming.length })}
        rows={upcoming}
        onSelect={pick}
        editing={editing}
        drag={drag}
        listRef={listRef}
        className="shrink-0"
        emptyText={clientText(
          'Nothing after this. Add something for everyone.'
        )}
        action={
          canRemove
            ? {
                label: clientText('Clear'),
                onClick: (anchor: HTMLElement) => void clearRoomQueue(anchor),
              }
            : undefined
        }
      />
      {levels?.add === 'block' ? null : (
        <button
          type="button"
          data-quick-search-open
          className="button-ghost max-md:bg-surface! min-h-11 shrink-0 max-md:sticky max-md:bottom-3 max-md:order-last max-md:mt-auto"
        >
          <IconPlus aria-hidden="true" className="size-4" />
          {clientText('Add to queue')}
        </button>
      )}
      {isHost ? (
        <p className="text-on-surface-subtle hidden shrink-0 text-13 md:block">
          {describeRules(rolePermissions.listener.add, djs)}{' '}
          <RulesButton className="text-editorial-ink focus-visible:outline-focus cursor-pointer underline underline-offset-4 focus-visible:outline-2">
            {clientText('Change permissions')}
          </RulesButton>
        </p>
      ) : null}
      <QueueGroup
        title={clientText('Played · {count}', { count: played.length })}
        rows={played}
        onSelect={pick}
        className="shrink-0"
      />
    </div>
  )
}
