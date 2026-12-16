/**
 * Art of a card, through the media pipeline.
 *
 * @module domains/seo/services/og-image/poster
 * @remarks Only same-origin `/media/<entity>/<id>/...` paths are accepted:
 * the path is parsed to a semantic media path and optimized by
 * {@link mediaService.optimizeMedia}, so the SSRF guard, source resolution
 * and the on-disk cache of `/media` apply. Arbitrary URLs are never fetched.
 */
import { mediaService } from '@media/services/media'
import { isStreamedMedia } from '@media/utils/image/media-path-guards'
import { sharp } from '@media/utils/sharp'
import { logger } from '@utils/logger-util'
import type { OgShape } from '../types'
import { OG_ART_SIZE } from '../template/art'

const MEDIA_PREFIX = '/media/'
/** Source width requested from the pipeline (>= twice the panel). */
const SOURCE_WIDTH = 720

const toSemanticPath = (url: string) => {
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

/**
 * Loads the art of a card as a data URI cropped to its panel.
 *
 * @param url - Origin-relative `/media/...` URL of the entity image
 * @param shape - Panel the image is cropped to
 * @returns Data URI, or `null` when there is no real image (placeholder,
 * invalid path, upstream failure): the card then draws a monogram
 */
export const loadOgPoster = async (
  url: string | null | undefined,
  shape: OgShape
): Promise<string | null> => {
  const parsed = url ? toSemanticPath(url) : null
  if (!parsed || shape === 'brand') return null
  try {
    const media = await mediaService.optimizeMedia(parsed, {
      width: SOURCE_WIDTH,
      quality: 80,
    })
    if (media.isPlaceholder || media.isDegraded) return null
    const { width, height } = OG_ART_SIZE[shape]
    const isLogo = shape === 'logo'
    const out = sharp(media.buffer).resize(
      isLogo ? width - 48 : width,
      isLogo ? height - 48 : height,
      { fit: isLogo ? 'inside' : 'cover', position: 'attention' }
    )
    const bytes = await (isLogo
      ? out.png()
      : out.jpeg({ quality: 88 })
    ).toBuffer()
    const mime = isLogo ? 'image/png' : 'image/jpeg'
    return `data:${mime};base64,${bytes.toString('base64')}`
  } catch (error) {
    logger.warn({ err: error, url }, 'og image art unavailable')
    return null
  }
}
