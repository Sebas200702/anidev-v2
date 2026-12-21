/**
 * Same-origin media lookup shared by the art and avatar loaders.
 *
 * @module domains/seo/services/og-image/poster/source
 */
import { mediaService } from '@media/services/media'
import { isStreamedMedia } from '@media/utils/image/media-path-guards'
import type { OptimizedMedia } from '@media/types/media-types'

const MEDIA_PREFIX = '/media/'

/** Parses an origin-relative `/media/...` URL; anything else is refused. */
export const toSemanticPath = (url: string) => {
  if (!url.startsWith(MEDIA_PREFIX)) return null
  const path = url.slice(MEDIA_PREFIX.length).split(/[?#]/)[0]
  try {
    const parsed = mediaService.parsePath(path)
    return parsed && !isStreamedMedia(parsed.entityType, parsed.mediaType)
      ? parsed
      : null
  } catch {
    return null
  }
}

/** Optimizes a parsed path; `null` for placeholders and degraded results. */
export const optimizeSemantic = async (
  parsed: NonNullable<ReturnType<typeof toSemanticPath>>,
  width: number
): Promise<OptimizedMedia | null> => {
  const media = await mediaService.optimizeMedia(parsed, { width, quality: 80 })
  return media.isPlaceholder || media.isDegraded ? null : media
}
