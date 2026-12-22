/**
 * RoomNow — the item the room is on: picture, title and who added it.
 *
 * @module domains/party/components/RoomNow/RoomNow
 */
import { Picture } from '@components/picture/Picture'
import { adderOf, toPlayerItem, usePartySession } from '@party/session'
import { getRowLabel } from '@player/components/QueueColumn'
import { getItemRoute } from '@player/utils/item-route'
import { useMemo } from 'react'
import type { MediaItem } from '@player/types'

const KICKERS = {
  episode: 'This episode',
  music: 'This song',
  trailer: 'This trailer',
  manga: 'This chapter',
}

const SHAPES: Record<MediaItem['kind'], string> = {
  episode: 'aspect-video w-32 sm:w-48',
  trailer: 'aspect-video w-32 sm:w-48',
  music: 'aspect-square w-20 sm:w-28',
  manga: 'aspect-2/3 w-20 sm:w-28',
}

export function RoomNow() {
  const items = usePartySession((state) => state.items)
  const members = usePartySession((state) => state.members)
  const uid = usePartySession((state) => state.playback?.uid ?? '')
  const found = items[uid]
  const item = useMemo(() => found && toPlayerItem(found), [found])
  if (!item) return null
  const adder = adderOf({ items, members }, uid)
  const href = getItemRoute(item)
  return (
    <section
      aria-label="Now playing"
      className="border-border flex items-start gap-4 border-t pt-5 sm:gap-5"
    >
      {item.artworkUrl ? (
        <Picture
          imageUrl={item.artworkUrl}
          alt=""
          imageStyles={`rounded-editorial shrink-0 object-cover ${SHAPES[item.kind]}`}
        />
      ) : null}
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <p className="kicker">{KICKERS[item.kind]}</p>
        <h2 className="font-heading text-lg leading-tight font-bold uppercase sm:text-22">
          {item.title}
        </h2>
        <p className="font-label text-on-surface-muted text-11 tracking-[0.12em]">
          {getRowLabel(item)}
        </p>
        <p className="text-on-surface-muted text-sm">
          {[
            item.kind === 'music' ? undefined : item.subtitle,
            adder && `Added by ${adder.name}`,
          ]
            .filter(Boolean)
            .join(' · ')}
        </p>
        {href ? (
          <a
            href={href}
            className="text-editorial-ink focus-visible:outline-focus hover:text-on-surface mt-1 w-fit text-13 underline underline-offset-4 focus-visible:outline-2"
          >
            Open its page
          </a>
        ) : null}
      </div>
    </section>
  )
}
