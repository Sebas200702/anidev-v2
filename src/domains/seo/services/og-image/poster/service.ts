/**
 * Art of a card, through the media pipeline.
 *
 * @module domains/seo/services/og-image/poster
 * @remarks Only same-origin `/media/<entity>/<id>/...` paths are accepted:
 * the path is parsed to a semantic media path and optimized by
 * {@link mediaService.optimizeMedia}, so the SSRF guard, source resolution
 * and the on-disk cache of `/media` apply. Arbitrary URLs are never fetched.
 * The banner follows `EntityHero`: the entity's own banner when it has one,
 * else its image enlarged, cropped to the top and blurred (the template
 * draws it at 60 % opacity), else nothing (the brand gradient). Song covers
 * keep the gradient: the song page draws no banner.
 */
import { OG_BANNER_HEIGHT, OG_SIZE } from '@seo/constants/og-image'
import { sharp } from '@media/utils/sharp'
import { logger } from '@utils/logger-util'
import type { OgShape } from '../types'
import { OG_FRAME_SIZE } from '../template/frame-size'
import { optimizeSemantic, toSemanticPath } from './source'

export { loadOgAvatars } from './avatars'

/** Source width requested from the pipeline (>= twice the frame). */
const SOURCE_WIDTH = 720
const BANNER_SOURCE_WIDTH = 1280
const BANNER = { width: OG_SIZE.width, height: OG_BANNER_HEIGHT } as const
/** `scale-125` of the backdrop art. */
const ART_SCALE = 1.25
/** Logo inset inside its plate (`p-4` at the card's scale). */
const LOGO_INSET = 20

const dataUri = (mime: string, bytes: Buffer): string =>
  `data:${mime};base64,${bytes.toString('base64')}`

const load = async (url: string | null | undefined, width: number) => {
  const parsed = url ? toSemanticPath(url) : null
  return parsed ? optimizeSemantic(parsed, width) : null
}

/** Frame crop plus the banner made from the same art. */
export interface OgArt {
  panel: string
  backdrop: string | null
}

/** The image enlarged, cropped to the top and blurred, as the banner. */
const artBanner = async (buffer: Buffer): Promise<string> => {
  const width = Math.round(BANNER.width * ART_SCALE)
  const height = Math.round(BANNER.height * ART_SCALE)
  const bytes = await sharp(buffer)
    .resize(width, height, { fit: 'cover', position: 'top' })
    .extract({
      left: Math.round((width - BANNER.width) / 2),
      top: Math.round((height - BANNER.height) / 2),
      ...BANNER,
    })
    .blur(10)
    .jpeg({ quality: 72 })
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
    const isLogo = shape === 'logo'
    const inset = isLogo ? LOGO_INSET * 2 : 0
    const panel = sharp(media.buffer).resize(width - inset, height - inset, {
      fit: isLogo ? 'inside' : 'cover',
      position: shape === 'portrait' || shape === 'round' ? 'north' : 'centre',
    })
    const bytes = await (isLogo
      ? panel.png()
      : panel.jpeg({ quality: 88 })
    ).toBuffer()
    return {
      panel: dataUri(isLogo ? 'image/png' : 'image/jpeg', bytes),
      backdrop:
        isLogo || shape === 'square' ? null : await artBanner(media.buffer),
    }
  } catch (error) {
    logger.warn({ err: error, url }, 'og image art unavailable')
    return null
  }
}

/**
 * Loads a real banner (anime banners, a studio's top work).
 *
 * @param url - Origin-relative `/media/...` URL of the banner
 * @returns The banner cropped to the card, or `null` without a real image
 */
export const loadOgBanner = async (
  url: string | null | undefined
): Promise<string | null> => {
  try {
    const media = await load(url, BANNER_SOURCE_WIDTH)
    if (!media) return null
    const bytes = await sharp(media.buffer)
      .resize(BANNER.width, BANNER.height, { fit: 'cover', position: 'top' })
      .jpeg({ quality: 80 })
      .toBuffer()
    return dataUri('image/jpeg', bytes)
  } catch (error) {
    logger.warn({ err: error, url }, 'og image banner unavailable')
    return null
  }
}
