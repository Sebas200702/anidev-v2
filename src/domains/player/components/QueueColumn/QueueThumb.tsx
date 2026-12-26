/**
 * QueueThumb — artwork of a queue row with its media-kind badge.
 *
 * @module domains/player/components/QueueColumn/QueueThumb
 * @remarks
 * 45px tall: video rows (episodes, trailers) are 80 wide, songs and manga are
 * square; a 20px badge in the bottom-right corner tells the kind.
 */
import { Picture } from '@components/picture/Picture'
import type { MediaKind } from '@player/types'
import {
  IconBook2,
  IconMovie,
  IconMusic,
  IconPlayerPlay,
} from '@tabler/icons-react'
import { toSizedMediaUrl } from '@shared/utils/media-variant'
import { getQueueThumbWidthClass, getQueueThumbSrcWidth } from './thumb-size'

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
  return (
    <span
      className={`bg-neutral-900 relative grid h-11.25 shrink-0 place-items-center overflow-hidden rounded-editorial ${getQueueThumbWidthClass(kind)}`}
    >
      {artworkUrl ? (
        <Picture
          imageUrl={toSizedMediaUrl(artworkUrl, getQueueThumbSrcWidth(kind))}
          alt=""
          loading="eager"
          fetchPriority="auto"
          imageStyles="size-full"
        />
      ) : (
        <Badge aria-hidden="true" className="size-4 text-neutral-400" />
      )}
      <span className="text-brand-300 absolute right-0 bottom-0 grid size-5 place-items-center bg-surface/85">
        <Badge aria-hidden="true" className="size-3.5" />
      </span>
    </span>
  )
}
