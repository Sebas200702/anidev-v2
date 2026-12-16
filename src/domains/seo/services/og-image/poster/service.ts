/**
 * Art of a card, through the media pipeline.
 *
 * @module domains/seo/services/og-image/poster
 * @remarks Only same-origin `/media/<entity>/<id>/...` paths are accepted:
 * the path is parsed to a semantic media path and optimized by
 * {@link mediaService.optimizeMedia}, so the SSRF guard, source resolution
 * and the on-disk cache of `/media` apply. Arbitrary URLs are never fetched.
 */
import { OG_SIZE } from '@seo/constants/og-image'
import { sharp } from '@media/utils/sharp'
import { logger } from '@utils/logger-util'
import type { OgShape } from '../types'
import { OG_ART_SIZE } from '../template/art'
import { optimizeSemantic, toSemanticPath } from './source'

export { loadOgAvatars } from './avatars'

/** Source width requested from the pipeline (>= twice the panel). */
const SOURCE_WIDTH = 720
const BACKDROP = { width: 640, height: OG_SIZE.height } as const

const dataUri = (mime: string, bytes: Buffer): string =>
  `data:${mime};base64,${bytes.toString('base64')}`

/** Panel crop plus the darkened, blurred texture behind the slab. */
export interface OgArt {
  panel: string
  backdrop: string | null
}

/**
 * Loads the art of a card cropped to its panel, with a background texture.
 *
 * @param url - Origin-relative `/media/...` URL of the entity image
 * @param shape - Panel the image is cropped to
 * @returns The art, or `null` when there is no real image (placeholder,
 * invalid path, upstream failure): the card then draws a monogram
 */
export const loadOgArt = async (
  url: string | null | undefined,
  shape: OgShape
): Promise<OgArt | null> => {
  const parsed = url ? toSemanticPath(url) : null
  if (!parsed || shape === 'brand') return null
  try {
    const media = await optimizeSemantic(parsed, SOURCE_WIDTH)
    if (!media) return null
    const { width, height } = OG_ART_SIZE[shape]
    const isLogo = shape === 'logo'
    const panel = sharp(media.buffer).resize(
      isLogo ? width - 48 : width,
      isLogo ? height - 48 : height,
      { fit: isLogo ? 'inside' : 'cover', position: 'attention' }
    )
    const panelBytes = await (isLogo
      ? panel.png()
      : panel.jpeg({ quality: 88 })
    ).toBuffer()
    const backdrop = isLogo
      ? null
      : dataUri(
          'image/jpeg',
          await sharp(media.buffer)
            .resize(BACKDROP.width, BACKDROP.height, { fit: 'cover' })
            .blur(14)
            .modulate({ brightness: 0.55, saturation: 1.2 })
            .jpeg({ quality: 70 })
            .toBuffer()
        )
    return {
      panel: dataUri(isLogo ? 'image/png' : 'image/jpeg', panelBytes),
      backdrop,
    }
  } catch (error) {
    logger.warn({ err: error, url }, 'og image art unavailable')
    return null
  }
}
