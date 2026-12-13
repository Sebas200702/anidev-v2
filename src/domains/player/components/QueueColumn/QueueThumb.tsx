/**
 * QueueThumb — artwork of a queue row with its media-kind badge.
 *
 * @module domains/player/components/QueueColumn/QueueThumb
 * @remarks
 * Shell FIG. 10: video rows (episodes, trailers) are 96x54, songs and manga
 * are 54 square; an 18px badge in the bottom-right corner tells the kind.
 */
import type { MediaKind } from '@player/types'
import {
  IconBook2,
  IconMovie,
  IconMusic,
  IconPlayerPlay,
} from '@tabler/icons-react'

const BADGE = {
  episode: IconMovie,
  trailer: IconPlayerPlay,
  music: IconMusic,
  manga: IconBook2,
} satisfies Record<MediaKind, unknown>

/** Props of {@link QueueThumb}. */
export interface QueueThumbProps {
  kind: MediaKind
  artworkUrl?: string
}

/** Thumbnail box with artwork (or a placeholder) and the kind badge. */
export function QueueThumb({ kind, artworkUrl }: Readonly<QueueThumbProps>) {
  const Badge = BADGE[kind]
  const isVideo = kind === 'episode' || kind === 'trailer'
  return (
    <span
      className={`bg-neutral-900 relative grid h-[54px] shrink-0 place-items-center overflow-hidden rounded-editorial ${isVideo ? 'w-24' : 'w-[54px]'}`}
    >
      {artworkUrl ? (
        <img
          src={artworkUrl}
          alt=""
          decoding="async"
          className="size-full object-cover"
        />
      ) : (
        <IconMusic aria-hidden="true" className="size-5 text-neutral-400" />
      )}
      <span className="text-brand-300 absolute right-0 bottom-0 grid size-[18px] place-items-center bg-[rgb(18_18_18/0.85)]">
        <Badge aria-hidden="true" className="size-3" />
      </span>
    </span>
  )
}
