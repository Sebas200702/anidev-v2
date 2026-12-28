/**
 * QueueThumb — artwork of a queue row.
 *
 * @module domains/player/components/QueueColumn/QueueThumb
 * @remarks
 * The row pattern's plain-edged art: 96x54 for video, a 40x56 cover for manga
 * and 48x48 for songs. Without artwork it shows the icon of the kind.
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
import { getQueueThumbSizeClass, getQueueThumbSrcWidth } from './thumb-size'

const ICONS = {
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

/** Small plain-edged artwork, or the icon of its kind. */
export function QueueThumb({ kind, artworkUrl }: Readonly<QueueThumbProps>) {
  const Placeholder = ICONS[kind]
  return (
    <span className={`card-thumb ${getQueueThumbSizeClass(kind)}`}>
      {artworkUrl ? (
        <Picture
          imageUrl={toSizedMediaUrl(artworkUrl, getQueueThumbSrcWidth(kind))}
          alt=""
          loading="eager"
          fetchPriority="auto"
          imageStyles="size-full"
        />
      ) : (
        <Placeholder aria-hidden="true" className="size-4 text-neutral-400" />
      )}
    </span>
  )
}
