/**
 * Attributes of a gallery tile's main link or button.
 *
 * @module domains/anime/components/anime-media-gallery/tile-link
 */
import type { translator } from '@shared/i18n/translate'
import { getDownloadName } from './bento'
import { VIEWER_GROUP } from './constants'
import { isVideoMedia } from './helpers'
import type { GalleryItem } from './types'

interface TileLinkInput {
  t: ReturnType<typeof translator>
  item: GalleryItem
  title: string
  kindLabel: string
  backdropUrl: string
  /** Set when the tile launches the trailer in the persistent player. */
  trailerId?: string
}

/** A trailer launcher, a new-tab video link or a viewer image item. */
export const buildTileLinkProps = ({
  t,
  item,
  title,
  kindLabel,
  backdropUrl,
  trailerId,
}: TileLinkInput) => {
  if (trailerId)
    return {
      type: 'button' as const,
      'aria-label': t('Play {kind} of {title}', { kind: kindLabel, title }),
      'data-trailer-launch': trailerId,
      'data-trailer-title': `${title} · ${kindLabel}`,
      'data-trailer-subtitle': title,
      'data-trailer-cover': backdropUrl,
    }
  if (isVideoMedia(item))
    return {
      target: '_blank',
      rel: 'noopener',
      'aria-label': t('{kind} of {title} (opens in a new tab)', {
        kind: kindLabel,
        title,
      }),
    }
  return {
    'aria-label': t('View {kind} of {title}', { kind: kindLabel, title }),
    'data-viewer-group': VIEWER_GROUP,
    'data-viewer-title': `${kindLabel} — ${title}`,
    'data-viewer-download-name': getDownloadName(item, title),
  }
}
