/**
 * The X profile to credit when the portrait shown was taken from it.
 *
 * @module domains/people/services/person/picture-credit
 */
import { detectMediaSource } from '@media/mappers/media-assets'
import { resolveMedia } from '@media/services/resolve-media'
import { MediaEntity, MediaSize, MediaType } from '@media/types/media-types'
import type { EntityLink } from '@people/utils/external-links'

const X_PROFILE = /^https?:\/\/(www\.)?(x|twitter)\.com\/[^/]/i

/**
 * @returns The stored X link, or `null` when the portrait is from elsewhere,
 * there is no link, or the pictures cannot be read
 */
export const findPictureCredit = async (
  malId: number,
  links: EntityLink[]
): Promise<string | null> => {
  const profile = links.find(({ href }) => X_PROFILE.test(href))
  if (!profile) return null
  const shown = await resolveMedia({
    entityType: MediaEntity.STAFF,
    entityId: malId,
    mediaType: MediaType.POSTER,
    mediaSize: MediaSize.SMALL,
  }).catch(() => undefined)
  return shown && detectMediaSource(shown.src) === 'x' ? profile.href : null
}
