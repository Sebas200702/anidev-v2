/**
 * Art of a card, through the media pipeline.
 *
 * @module domains/seo/services/og-image/poster
 * @remarks Only same-origin `/media/<entity>/<id>/...` paths are accepted:
 * the path is parsed to a semantic media path and optimized by
 * {@link mediaService.optimizeMedia}, so the SSRF guard, source resolution
 * and the on-disk cache of `/media` apply. Arbitrary URLs are never fetched.
 * The backdrop is the entity's own banner when it has one, else its art,
 * both blurred at half the card size (the template draws them faint and
 * stretched); logos make no backdrop.
 */
import { sharp } from '@media/utils/sharp'
import { logger } from '@utils/logger-util'
import type { OgShape } from '@seo/services/og-image/types'
import {
  OG_FRAME_BORDER,
  OG_FRAME_SIZE,
} from '@seo/services/og-image/template/frame-size'
import { optimizeSemantic, toSemanticPath } from './source'

export { loadOgAvatars } from './avatars'

/** Source width requested from the pipeline (~twice the frame). */
const SOURCE_WIDTH = 720
const BANNER_SOURCE_WIDTH = 640
/** Backdrop raster: half the card, blurred, so a stretch costs nothing. */
const BACKDROP = { width: 600, height: 315 } as const
const BANNER_BLUR = 1
const ART_BLUR = 12
/** Logo inset inside its plate. */
const LOGO_INSET = 40

const dataUri = (mime: string, bytes: Buffer): string =>
  `data:${mime};base64,${bytes.toString('base64')}`

const load = async (url: string | null | undefined, width: number) => {
  const parsed = url ? toSemanticPath(url) : null
  return parsed ? optimizeSemantic(parsed, width) : null
}

/** Frame crop plus the backdrop made from the same art. */
export interface OgArt {
  panel: string
  backdrop: string | null
}

/** The image cropped to the card's ratio and blurred, as the backdrop. */
const blurred = async (
  buffer: Buffer,
  sigma: number,
  position: string
): Promise<string> => {
  const bytes = await sharp(buffer)
    .resize(BACKDROP.width, BACKDROP.height, { fit: 'cover', position })
    .blur(sigma)
    .jpeg({ quality: 70 })
    .toBuffer()
  return dataUri('image/jpeg', bytes)
}

/**
 * Loads the art of a card cropped to its frame, with the banner it implies.
 *
 * @param url - Origin-relative `/media/...` URL of the entity image
 * @param shape - Frame the image is cropped to
 * @returns The art, or `null` when there is no real image (placeholder,
 * invalid path, upstream failure): the card then draws the media plate
 */
export const loadOgArt = async (
  url: string | null | undefined,
  shape: OgShape
): Promise<OgArt | null> => {
  if (shape === 'brand') return null
  try {
    const media = await load(url, SOURCE_WIDTH)
    if (!media) return null
    const { width, height } = OG_FRAME_SIZE[shape]
    const isLogo = shape === 'logo' || shape === 'logo-art'
    const inset = OG_FRAME_BORDER * 2 + (isLogo ? LOGO_INSET : 0)
    const position =
      shape === 'portrait' || shape === 'round' ? 'north' : 'centre'
    const panel = sharp(media.buffer).resize(width - inset, height - inset, {
      fit: isLogo ? 'inside' : 'cover',
      position,
    })
    const bytes = await (isLogo
      ? panel.png()
      : panel.jpeg({ quality: 88 })
    ).toBuffer()
    return {
      panel: dataUri(isLogo ? 'image/png' : 'image/jpeg', bytes),
      backdrop: isLogo ? null : await blurred(media.buffer, ART_BLUR, position),
    }
  } catch (error) {
    logger.warn({ err: error, url }, 'og image art unavailable')
    return null
  }
}

/**
 * Loads a real banner (anime banners, a studio's top work) as the backdrop.
 *
 * @param url - Origin-relative `/media/...` URL of the banner
 * @returns The banner, lightly blurred, or `null` without a real image
 */
export const loadOgBanner = async (
  url: string | null | undefined
): Promise<string | null> => {
  try {
    const media = await load(url, BANNER_SOURCE_WIDTH)
    if (!media) return null
    return await blurred(media.buffer, BANNER_BLUR, 'top')
  } catch (error) {
    logger.warn({ err: error, url }, 'og image banner unavailable')
    return null
  }
}
