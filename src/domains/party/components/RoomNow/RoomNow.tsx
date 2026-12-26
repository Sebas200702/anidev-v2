/**
 * RoomNow — "This episode" and "From the anime" of what the room is on.
 *
 * @module domains/party/components/RoomNow/RoomNow
 */
import { SectionHeadingView } from '@components/section-heading/SectionHeadingView'
import { adderOf, toPlayerItem, usePartySession } from '@party/session'
import { getItemRoute } from '@player/utils/item-route'
import { useMemo } from 'react'
import { getNeighbours } from './neighbours'
import { RoomAnime } from './RoomAnime'
import { RoomItem } from './RoomItem'
import { RoomNeighbours } from './RoomNeighbours'
import { useRoomBlocks } from './use-room-blocks'

const HEADINGS = {
  episode: { title: 'This episode', emblem: 'tv' },
  music: { title: 'This song', emblem: 'bookmark' },
  trailer: { title: 'This trailer', emblem: 'bookmark' },
  manga: { title: 'This chapter', emblem: 'bookmark' },
} as const

export function RoomNow() {
  const items = usePartySession((state) => state.items)
  const order = usePartySession((state) => state.order)
  const members = usePartySession((state) => state.members)
  const uid = usePartySession((state) => state.playback?.uid ?? '')
  const found = items[uid]
  const item = useMemo(() => found && toPlayerItem(found), [found])
  const { episode, context, entity } = useRoomBlocks(item)
  if (!item) return null
  const heading = HEADINGS[item.kind]
  const aired = context?.meta.find(({ icon }) => icon === 'calendar')?.label
  return (
    <div className="flex min-w-0 flex-col gap-12">
      <section
        aria-labelledby="party-now"
        className="flex min-w-0 flex-col gap-4"
      >
        <SectionHeadingView
          headingId="party-now"
          title={heading.title}
          kanji="今回"
          emblem={heading.emblem}
          count={
            item.kind === 'episode'
              ? `E${String(item.payload.number).padStart(2, '0')}`
              : undefined
          }
        />
        <RoomItem
          item={item}
          aired={aired}
          description={episode?.synopsis}
          addedBy={adderOf({ items, members }, uid)?.name}
          href={getItemRoute(item)}
        />
        <RoomNeighbours {...getNeighbours(items, order, uid)} />
      </section>
      {entity ? <RoomAnime entity={entity} /> : null}
    </div>
  )
}
