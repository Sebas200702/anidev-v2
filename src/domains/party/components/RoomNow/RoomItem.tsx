/**
 * RoomItem — artwork, title, facts and description of the item on.
 *
 * @module domains/party/components/RoomNow/RoomItem
 */
import { Picture } from '@components/picture/Picture'
import type { MediaItem } from '@player/types'
import {
  IconBook2,
  IconCalendar,
  IconClock,
  IconMovie,
  IconMusic,
  IconPlayerPlay,
  IconUser,
} from '@tabler/icons-react'
import { clientText } from '@shared/i18n/translate/client'

const GLYPHS = {
  episode: IconMovie,
  trailer: IconPlayerPlay,
  music: IconMusic,
  manga: IconBook2,
}

const SHAPES: Record<MediaItem['kind'], string> = {
  episode: 'aspect-video w-32 sm:w-60',
  trailer: 'aspect-video w-32 sm:w-60',
  music: 'aspect-square w-24 sm:w-34',
  manga: 'aspect-2/3 w-24 sm:w-34',
}

export interface RoomItemProps {
  item: MediaItem
  aired?: string
  description?: string | null
  addedBy?: string
  href?: string
}

export function RoomItem({
  item,
  aired,
  description,
  addedBy,
  href,
}: Readonly<RoomItemProps>) {
  const Glyph = GLYPHS[item.kind]
  const shape = `rounded-editorial shrink-0 ${SHAPES[item.kind]}`
  const minutes = item.durationSeconds
    ? clientText('{count} min', {
        count: Math.max(1, Math.round(item.durationSeconds / 60)),
      })
    : ''
  const facts = [
    { Icon: IconCalendar, label: aired },
    { Icon: IconClock, label: minutes },
    {
      Icon: IconUser,
      label: addedBy && clientText('Added by {name}', { name: addedBy }),
    },
  ].filter(({ label }) => label)
  const subtitle = item.kind === 'music' ? undefined : item.subtitle
  return (
    <div className="flex min-w-0 items-start gap-3.5 sm:gap-5">
      {item.artworkUrl ? (
        <span className={`${shape} overflow-hidden`}>
          <Picture
            imageUrl={item.artworkUrl}
            alt=""
            imageStyles="size-full object-cover"
          />
        </span>
      ) : (
        <span
          aria-hidden="true"
          className={`${shape} bg-surface-raised text-on-surface-subtle grid place-items-center`}
        >
          <Glyph className="size-8" />
        </span>
      )}
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <h3 className="font-heading text-lg leading-tight font-bold uppercase sm:text-xl">
          {item.title}
        </h3>
        <p className="font-label text-on-surface-muted text-11 flex flex-wrap items-center gap-x-4 gap-y-1 tracking-[0.12em] uppercase">
          {facts.map(({ Icon, label }) => (
            <span key={label} className="inline-flex items-center gap-1.5">
              <Icon aria-hidden="true" className="size-3.5" />
              {label}
            </span>
          ))}
        </p>
        {item.kind !== 'episode' && subtitle ? (
          <p className="text-on-surface-muted text-13">{subtitle}</p>
        ) : null}
        {description ? (
          <p className="line-clamp-3 max-w-[70ch] text-sm leading-relaxed text-neutral-300">
            {description}
          </p>
        ) : null}
        {item.kind !== 'episode' && href ? (
          <a
            href={href}
            className="text-editorial-ink focus-visible:outline-focus hover:text-on-surface text-13 w-fit underline underline-offset-4 focus-visible:outline-2"
          >
            {clientText('Open its page')}
          </a>
        ) : null}
      </div>
    </div>
  )
}
