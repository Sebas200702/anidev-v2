/**
 * The room's queue as rows, each with the picture of who added it.
 *
 * @module domains/party/components/RoomQueue/use-room-rows
 */
import { PartyAvatar } from '@party/components/PartyAvatar'
import { adderOf, levelOf, toPlayerItem, usePartySession } from '@party/session'
import {
  type QueueRowData,
  toUpcomingRows,
} from '@player/components/QueueColumn'
import { useMemo } from 'react'

export interface RoomRows {
  current?: QueueRowData
  upcoming: QueueRowData[]
  played: QueueRowData[]
}

export const useRoomRows = (): RoomRows => {
  const items = usePartySession((state) => state.items)
  const order = usePartySession((state) => state.order)
  const members = usePartySession((state) => state.members)
  const userId = usePartySession((state) => state.userId)
  const currentUid = usePartySession((state) => state.playback?.uid ?? null)
  const isPlaying = usePartySession(
    (state) => state.playback?.status === 'playing'
  )
  // Whoever may take anything out does not need to know which are theirs.
  const isTold = usePartySession(
    (state) => levelOf(state, 'remove') === 'block'
  )
  return useMemo(() => {
    const rows = order
      .flatMap((uid) => items[uid] ?? [])
      .flatMap((item) =>
        toUpcomingRows([{ ...toPlayerItem(item), durationSeconds: undefined }])
      )
      .map((row): QueueRowData => {
        const adder = adderOf({ items, members }, row.uid)
        const isMine = items[row.uid]?.addedBy === userId
        const who = isMine ? 'you' : adder?.name
        return {
          ...row,
          label: isMine && isTold ? `${row.label} · ADDED BY YOU` : row.label,
          badge: adder ? (
            <PartyAvatar
              {...adder}
              size="xs"
              label={`Added by ${who}`}
              className="mr-1.5"
            />
          ) : undefined,
        }
      })
    const at = currentUid === null ? rows.length : order.indexOf(currentUid)
    const current = rows[at]
    return {
      current: current && {
        ...current,
        isCurrent: true,
        badge: (
          <>
            {current.badge}
            {isPlaying ? (
              <span
                aria-hidden="true"
                className="party-eq text-brand-400 mr-1.5"
              />
            ) : null}
          </>
        ),
      },
      upcoming: rows.slice(at + 1),
      played: rows.slice(0, at).map((row) => ({ ...row, isHistory: true })),
    }
  }, [items, order, members, userId, currentUid, isPlaying, isTold])
}
