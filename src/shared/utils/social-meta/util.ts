/**
 * Open Graph / Twitter values the base layout emits.
 *
 * @module shared/utils/social-meta/util
 */

/** Open Graph object types the pages use. */
export type OgType =
  | 'website'
  | 'video.tv_show'
  | 'video.movie'
  | 'video.episode'
  | 'book'
  | 'profile'
  | 'music.song'

/** Input of {@link resolveSocialMeta}. */
export interface SocialMetaInput {
  /** Site origin, no trailing slash. */
  baseUrl: string
  /** Absolute URL of the default card. */
  defaultImage: string
  title: string
  imageUrl?: string
  imageAlt?: string
  ogType?: OgType
}

/** Resolved social values. */
export interface SocialMeta {
  image: string
  imageAlt: string
  imageWidth?: number
  imageHeight?: number
  ogType: OgType
  twitterCard: 'summary_large_image'
  siteName: string
}

const OG_CARD_WIDTH = 1200
const OG_CARD_HEIGHT = 630

/**
 * Absolute image URL (default card when empty), alt, type and card size.
 *
 * @remarks Dimensions are emitted only for the generated `/og/` cards, whose
 * size is known (1200x630).
 */
export const resolveSocialMeta = ({
  baseUrl,
  defaultImage,
  title,
  imageUrl,
  imageAlt,
  ogType = 'website',
}: SocialMetaInput): SocialMeta => {
  const image = imageUrl
    ? new URL(imageUrl, `${baseUrl}/`).toString()
    : defaultImage
  const isCard = new URL(image).pathname.startsWith('/og/')
  return {
    image,
    imageAlt: imageAlt || title,
    ...(isCard && { imageWidth: OG_CARD_WIDTH, imageHeight: OG_CARD_HEIGHT }),
    ogType,
    twitterCard: 'summary_large_image',
    siteName: 'AniDev',
  }
}
