/**
 * The credit of the picture a `/media` URL shows.
 *
 * @module domains/media/services/picture-credit/service
 */
import type { PictureCredit } from '@components/picture-credit/types'
import { detectMediaSource } from '@media/mappers/media-assets'
import { toCommonsCredit } from '@media/mappers/media-credit'
import { artistMediaRepository } from '@media/repositories/artist-media'
import { staffMediaRepository } from '@media/repositories/staff-media'
import { resolveMedia } from '@media/services/resolve-media'
import { parseMediaPath } from '@media/utils/image'
import type { SemanticMediaPath } from '@media/types/media-types'

const X_PROFILE = /^https?:\/\/(www\.)?(x|twitter)\.com\/[^/]/i

const getRows = ({ entityType, entityId }: SemanticMediaPath) => {
  if (entityType === 'staff') {
    return staffMediaRepository.getMediaByStaffId(entityId)
  }
  if (entityType === 'artist') {
    return artistMediaRepository.getMediaByArtistId(entityId)
  }
  return Promise.resolve([])
}

const readCredit = async (
  path: SemanticMediaPath,
  links: { href: string }[]
): Promise<PictureCredit | null> => {
  const shown = await resolveMedia(path)
  if (detectMediaSource(shown.src) === 'x') {
    const profile = links.find(({ href }) => X_PROFILE.test(href))
    return profile ? { source: 'x', href: profile.href } : null
  }
  const row = (await getRows(path)).find(({ id }) => id === shown.id)
  return row ? toCommonsCredit(row) : null
}

/**
 * @param imageUrl - `/media/staff/…` or `/media/artist/…` URL of the picture
 * @param links - Stored links of the person, for an X portrait
 * @returns `null` when nothing is to be credited or it cannot be read
 */
export const findPictureCredit = async (
  imageUrl: string | null | undefined,
  links: { href: string }[]
): Promise<PictureCredit | null> => {
  const [route = ''] = (imageUrl ?? '').split('?')
  const path = route && parseMediaPath(route.replace(/^\/media\//, ''))
  if (!path) return null
  return await readCredit(path, links).catch(() => null)
}
