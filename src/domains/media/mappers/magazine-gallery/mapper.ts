/**
 * Gallery of a magazine's logos, each with the credit its licence asks for.
 *
 * @module domains/media/mappers/magazine-gallery/mapper
 */
import { mapEntityGallery } from '@media/mappers/entity-gallery'
import type { MagazineMediaAsset } from '@media/types/magazine-media'
import type { MagazineMediaItem, MediaCredit } from './types'

/** Public domain dedications ask for no credit. */
const PUBLIC_DOMAIN = /^\s*(public domain|pd\b|cc0)/i

const toLink = (url: string | null): string | null =>
  url && /^https?:\/\//i.test(url) ? url : null

const toCredit = (asset: MagazineMediaAsset): MediaCredit | undefined => {
  const license = asset.license?.trim()
  if (!license || PUBLIC_DOMAIN.test(license)) return undefined
  return {
    author: asset.author?.trim() || null,
    license,
    licenseUrl: toLink(asset.licenseUrl),
    fileUrl: toLink(asset.filePageUrl),
  }
}

export const mapMagazineGallery = (
  magazineId: number,
  assets: MagazineMediaAsset[]
): MagazineMediaItem[] => {
  const credits = new Map(assets.map((asset) => [asset.id, toCredit(asset)]))
  return mapEntityGallery('magazine', magazineId, assets).map((item) => {
    const credit = credits.get(item.id)
    return credit ? { ...item, credit } : item
  })
}
