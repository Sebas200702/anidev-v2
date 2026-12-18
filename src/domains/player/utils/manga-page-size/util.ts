/**
 * The size a manga page is asked for.
 *
 * @module domains/player/utils/manga-page-size/util
 */
import { MANGA_IMAGE_PROXY_PATH } from '@manga/services/manga-image-token/constants'

/** `?size=light` on a page of the proxy when Light is chosen and the device is on mobile data. */
export const sizePageUrl = (
  url: string,
  size: 'original' | 'light',
  isOnMobileData: boolean
): string =>
  size === 'light' && isOnMobileData && url.startsWith(MANGA_IMAGE_PROXY_PATH)
    ? `${url}?size=light`
    : url
