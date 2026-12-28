/**
 * The room's queue as rows: who added each thing is in its meta line, and a
 * song or a chapter links to its page.
 *
 * @module domains/party/components/RoomQueue/use-room-rows
 */
import { adderOf, toPlayerItem, usePartySession } from '@party/session'
import {
  type QueueRowData,
  toUpcomingRows,
} from '@player/components/QueueColumn'
import type { MediaItem } from '@player/types'
import { getItemRoute } from '@player/utils/item-route'
import { useMemo } from 'react'
import { clientText } from '@shared/i18n/translate/client'

export interface RoomRows {
  current?: QueueRowData
  upcoming: QueueRowData[]
  played: QueueRowData[]
}

const toPageLink = (item: MediaItem) =>
  item.kind === 'music' || item.kind === 'manga' ? (
    <a
      href={getItemRoute(item)}
      className="text-editorial-ink focus-visible:outline-focus flex min-h-11 shrink-0 items-center px-1 text-xs underline underline-offset-4 focus-visible:outline-2"
    >
      {clientText('Open its page')}
    </a>
  ) : undefined

export const useRoomRows = (): RoomRows => {
  const items = usePartySession((state) => state.items)
  const order = usePartySession((state) => state.order)
  const members = usePartySession((state) => state.members)
  const userId = usePartySession((state) => state.userId)
  const currentUid = usePartySession((state) => state.playback?.uid ?? null)
  const isPlaying = usePartySession(
    (state) => state.playback?.status === 'playing'
  )
  return useMemo(() => {
    const rows = order
      .flatMap((uid) => items[uid] ?? [])
      .map((queued): QueueRowData => {
        const item = toPlayerItem(queued)
        const [row] = toUpcomingRows([{ ...item, durationSeconds: undefined }])
        const isMine = queued.addedBy === userId
        const who = adderOf({ items, members }, row.uid)?.name
        const added = isMine
          ? clientText('{label} · Added by you', { label: row.label })
          : who &&
            clientText('{label} · Added by {name}', {
              label: row.label,
              name: who,
            })
        return {
          ...row,
          label: added || row.label,
          badge: toPageLink(item),
        }
      })
    const at = currentUid === null ? rows.length : order.indexOf(currentUid)
    const current = rows[at]
    return {
      current: current && {
        ...current,
        isCurrent: true,
        badge:
          current.badge || isPlaying ? (
            <>
              {current.badge}
              {isPlaying ? (
                <span
                  aria-hidden="true"
                  className="party-eq text-brand-400 mr-1.5"
                />
              ) : null}
            </>
          ) : undefined,
      },
      upcoming: rows.slice(at + 1),
      played: rows.slice(0, at).map((row) => ({ ...row, isHistory: true })),
    }
  }, [items, order, members, userId, currentUid, isPlaying])
}
